package org.aspendiscovery.omeka;

import com.turning_leaf_technologies.strings.AspenStringUtils;
import org.ini4j.Ini;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.sql.*;
import java.text.SimpleDateFormat;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.Date;
import java.util.HashMap;
import java.util.HashSet;
import java.util.TimeZone;
import java.util.function.Consumer;
import java.util.function.IntSupplier;
import java.util.zip.CRC32;

public class OmekaExtractor {
	private static final int ITEMS_PER_PAGE = 100;
	private static final String PRIMARY_MEDIA_KEY = "aspen:primaryMedia";
	private static final String MEDIA_KEY = "aspen:media";
	private static final String DUBLIN_CORE_PREFIX = "dcterms:";
	private static final long DAILY_SWEEP_INTERVAL_SECONDS = 24 * 60 * 60;
	private static final long MODIFIED_AFTER_BUFFER_SECONDS = 10 * 60;
	private static final HttpClient HTTP_CLIENT = HttpClient.newBuilder()
			.version(HttpClient.Version.HTTP_1_1)
			.followRedirects(HttpClient.Redirect.NEVER)
			.connectTimeout(Duration.ofSeconds(10))
			.build();
	private static final String PUBLIC_FLAG_KEY = "o:is_public";
	private static final String CLASSIC_FILE_SORT = "sort_field=id&sort_dir=a";
	private static final String[] MEDIA_KEYS_TO_KEEP = {"o:id", PUBLIC_FLAG_KEY, "o:media_type", "o:thumbnail_urls", "o:original_url", "id", "order", "mime_type", "file_urls"};

	private final OmekaSetting setting;
	private final OmekaExportLogEntry logEntry;
	private final Connection aspenConn;
	private final Ini configIni;

	private final Long startTimeForLogging;
	private final CRC32 checksumCalculator = new CRC32();
	private final HashSet<Long> processedOmekaIds = new HashSet<>();
	private final HashMap<Long, JSONObject> mediaById = new HashMap<>();
	private final HashMap<Long, ArrayList<JSONObject>> classicFilesByItem = new HashMap<>();

	private PreparedStatement addTitleStmt;
	private PreparedStatement updateTitleStmt;
	private PreparedStatement updateLastSeenStmt;
	private PreparedStatement markTitleDeletedStmt;

	private OmekaOpenArchivesIndexer openArchivesIndexer;
	private boolean indexHadErrors = false;
	private boolean passWasStopped = false;
	private boolean mediaReadWasShort = false;
	private String lastRequestFailure = "no response";
	private final ArrayList<Long> indexedTitleIds = new ArrayList<>();

	private enum PassType {
		INCREMENTAL,
		DAILY_SWEEP,
		FULL_RELOAD
	}

	private PassType passType;

	public OmekaExtractor(Connection aspenConn, OmekaSetting setting, Ini configIni, OmekaExportLogEntry logEntry) {
		this.aspenConn = aspenConn;
		this.setting = setting;
		this.configIni = configIni;
		this.logEntry = logEntry;

		Date startTime = new Date();
		startTimeForLogging = startTime.getTime() / 1000;
	}

	public boolean exportOmekaData() {
		try {
			addTitleStmt = aspenConn.prepareStatement("INSERT INTO omeka_title (settingId, omekaId, title, mediaType, thumbnailUrl, rawChecksum, rawResponseLength, rawResponse, lastSeen, deleted) VALUES (?, ?, ?, ?, ?, ?, ?, COMPRESS(?), ?, 0)", PreparedStatement.RETURN_GENERATED_KEYS);
			updateTitleStmt = aspenConn.prepareStatement("UPDATE omeka_title SET title = ?, mediaType = ?, thumbnailUrl = ?, rawChecksum = ?, rawResponseLength = ?, rawResponse = COMPRESS(?), lastSeen = ?, deleted = 0 WHERE id = ?");
			updateLastSeenStmt = aspenConn.prepareStatement("UPDATE omeka_title SET lastSeen = ? WHERE id = ?");
			markTitleDeletedStmt = aspenConn.prepareStatement("UPDATE omeka_title SET deleted = 1 WHERE id = ?");

			passType = determinePassType();
			logEntry.addNote(getPassDescription() + " for setting " + OmekaMetadata.escapeHtml(setting.getName()));
			logEntry.saveResults();
			clearFullUpdateRequest();

			HashMap<Long, OmekaTitle> existingTitles = loadExistingTitles();
			HashSet<String> scopedSetIds = getScopedSetIds();
			boolean allItemsAreScoped = scopedSetIds == null;
			boolean bulkMediaLoadIsWorthwhile = passType == PassType.FULL_RELOAD && allItemsAreScoped;
			if (bulkMediaLoadIsWorthwhile) {
				loadMediaCache();
			}

			boolean hadErrorsExtracting = extractItems(scopedSetIds, existingTitles);

			boolean everyItemWasListed = !hadErrorsExtracting && passType != PassType.INCREMENTAL;
			if (everyItemWasListed) {
				removeTitlesNotSeenInExport(existingTitles);
			}
		} catch (Exception e) {
			logEntry.incErrors("Error exporting Omeka data " + OmekaMetadata.escapeHtml(e.toString()));
		}
		closeIndexer();
		finishPass();
		boolean passMadeChanges = logEntry.getNumChanges() > 0;
		return passMadeChanges && !logEntry.hasErrors();
	}

	private void closeIndexer() {
		if (openArchivesIndexer == null) {
			return;
		}
		openArchivesIndexer.close();
		indexHadErrors = openArchivesIndexer.hadIndexErrors();
		openArchivesIndexer = null;
	}

	private void finishPass() {
		boolean passNeverStarted = passType == null;
		if (passNeverStarted) {
			return;
		}
		try {
			setLastUpdateTimeForSetting();
			addTitleStmt.close();
			updateTitleStmt.close();
			updateLastSeenStmt.close();
			markTitleDeletedStmt.close();
		} catch (SQLException e) {
			logEntry.incErrors("Error saving the result of the Omeka extract", e);
		}
	}

	private void clearFullUpdateRequest() throws SQLException {
		boolean fullUpdateWasRequested = passType == PassType.FULL_RELOAD && setting.doFullReload();
		if (!fullUpdateWasRequested) {
			return;
		}
		PreparedStatement clearFullUpdateStmt = aspenConn.prepareStatement("UPDATE omeka_settings SET runFullUpdate = 0, lastUpdateOfAllRecords = 0 WHERE id = ?");
		clearFullUpdateStmt.setLong(1, setting.getId());
		clearFullUpdateStmt.executeUpdate();
		clearFullUpdateStmt.close();
		logEntry.addNote("Disabling Run Full Update option at the start of the full update.");
	}

	private void requestFullUpdate() throws SQLException {
		PreparedStatement requestFullUpdateStmt = aspenConn.prepareStatement("UPDATE omeka_settings SET runFullUpdate = 1 WHERE id = ?");
		requestFullUpdateStmt.setLong(1, setting.getId());
		requestFullUpdateStmt.executeUpdate();
		requestFullUpdateStmt.close();
		logEntry.addNote("Enabling Run Full Update option again because the extract had errors.");
	}

	private PassType determinePassType() {
		boolean neverFullyLoaded = setting.getLastUpdateOfAllRecords() == 0;
		boolean fullReloadIsDue = setting.doFullReload() || neverFullyLoaded;
		if (fullReloadIsDue) {
			return PassType.FULL_RELOAD;
		}
		boolean sweepIsDue = setting.getLastUpdateOfAllRecords() < (startTimeForLogging - DAILY_SWEEP_INTERVAL_SECONDS);
		if (sweepIsDue) {
			return PassType.DAILY_SWEEP;
		}
		return PassType.INCREMENTAL;
	}

	private String getPassDescription() {
		switch (passType) {
			case FULL_RELOAD:
				return "Starting full update from Omeka";
			case DAILY_SWEEP:
				return "Starting daily sweep of all Omeka items for changes and deletions";
			default:
				return "Starting update of changed records from Omeka";
		}
	}

	private HashMap<Long, OmekaTitle> loadExistingTitles() throws SQLException {
		HashMap<Long, OmekaTitle> existingTitles = new HashMap<>();
		PreparedStatement getExistingTitlesStmt = aspenConn.prepareStatement("SELECT id, omekaId, rawChecksum, rawResponseLength, lastSeen, deleted FROM omeka_title WHERE settingId = ?", ResultSet.TYPE_FORWARD_ONLY, ResultSet.CONCUR_READ_ONLY);
		getExistingTitlesStmt.setLong(1, setting.getId());
		ResultSet existingTitlesRS = getExistingTitlesStmt.executeQuery();
		while (existingTitlesRS.next()) {
			OmekaTitle existingTitle = new OmekaTitle(
				existingTitlesRS.getLong("id"),
				existingTitlesRS.getLong("omekaId"),
				existingTitlesRS.getLong("rawChecksum"),
				existingTitlesRS.getLong("rawResponseLength"),
				existingTitlesRS.getLong("lastSeen"),
				existingTitlesRS.getBoolean("deleted")
			);
			existingTitles.put(existingTitle.getOmekaId(), existingTitle);
		}
		existingTitlesRS.close();
		getExistingTitlesStmt.close();
		return existingTitles;
	}

	private String getModifiedAfterQueryValue() {
		long extractChangesSince = setting.getLastUpdateOfChangedRecords() - MODIFIED_AFTER_BUFFER_SECONDS;
		SimpleDateFormat modifiedAfterFormatter = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss");
		modifiedAfterFormatter.setTimeZone(TimeZone.getTimeZone("UTC"));
		return modifiedAfterFormatter.format(new Date(extractChangesSince * 1000));
	}

	private boolean extractItems(HashSet<String> scopedSetIds, HashMap<Long, OmekaTitle> existingTitles) {
		if (scopedSetIds == null) {
			return extractItemsForSet(null, existingTitles);
		}
		if (scopedSetIds.isEmpty()) {
			logEntry.addNote("No item sets or collections are scoped, skipping extraction for setting " + OmekaMetadata.escapeHtml(setting.getName()));
			return false;
		}
		boolean hadErrors = false;
		for (String setId : scopedSetIds) {
			hadErrors |= extractItemsForSet(setId, existingTitles);
		}
		return hadErrors;
	}

	private HashSet<String> getScopedSetIds() throws SQLException {
		HashSet<String> scopedSetIds = new HashSet<>();
		PreparedStatement getScopesStmt = aspenConn.prepareStatement("SELECT includeAllItemSets, itemSetIds FROM omeka_scopes WHERE settingId = ?", ResultSet.TYPE_FORWARD_ONLY, ResultSet.CONCUR_READ_ONLY);
		getScopesStmt.setLong(1, setting.getId());
		ResultSet scopesRS = getScopesStmt.executeQuery();
		boolean anyScopeIncludesAllItems = false;
		while (scopesRS.next()) {
			if (scopesRS.getBoolean("includeAllItemSets")) {
				anyScopeIncludesAllItems = true;
				break;
			}
			scopedSetIds.addAll(OmekaScopeMap.parseItemSetIds(scopesRS.getString("itemSetIds")));
		}
		scopesRS.close();
		getScopesStmt.close();
		if (anyScopeIncludesAllItems) {
			return null;
		}
		return scopedSetIds;
	}

	private boolean extractItemsForSet(String setId, HashMap<Long, OmekaTitle> existingTitles) {
		String baseQueryString = "per_page=" + ITEMS_PER_PAGE + "&" + getSortQueryString();
		if (setId != null) {
			String setFilterName = setting.isClassic() ? "collection" : "item_set_id";
			baseQueryString += "&" + setFilterName + "=" + URLEncoder.encode(setId, StandardCharsets.UTF_8);
		}
		if (passType == PassType.INCREMENTAL) {
			String modifiedParameterName = setting.isClassic() ? "modified_since" : "modified_after";
			baseQueryString += "&" + modifiedParameterName + "=" + URLEncoder.encode(getModifiedAfterQueryValue(), StandardCharsets.UTF_8);
		}
		return readAllPages("/api/items", baseQueryString, items -> processItems(items, existingTitles));
	}

	private boolean readAllPages(String path, String baseQueryString, Consumer<JSONArray> pageHandler) {
		return readPages(path, baseQueryString, pageHandler, () -> 0, -1);
	}

	private boolean readPages(String path, String baseQueryString, Consumer<JSONArray> pageHandler, IntSupplier collectedCount, int expectedTotal) {
		int page = 1;
		while (true) {
			if (passWasStopped) {
				return true;
			}
			String url = buildApiUrl(path, "page=" + page + "&" + baseQueryString);
			String responseBody = callOmekaWithRetries(url);
			if (responseBody == null) {
				logEntry.incErrors("Did not get a successful API response from " + getRedactedUrl(url) + " (" + lastRequestFailure + ")");
				return true;
			}
			JSONArray results;
			try {
				results = new JSONArray(responseBody);
			} catch (JSONException e) {
				logEntry.incErrors("Could not parse response from " + getRedactedUrl(url) + " as JSON");
				return true;
			}
			if (results.isEmpty()) {
				return false;
			}
			pageHandler.accept(results);
			logEntry.saveResults();
			boolean expectedTotalReached = expectedTotal >= 0 && collectedCount.getAsInt() >= expectedTotal;
			boolean serverMayCapPageSize = setting.isClassic();
			boolean lastPageReached = expectedTotalReached || (!serverMayCapPageSize && results.length() < ITEMS_PER_PAGE);
			if (lastPageReached) {
				return false;
			}
			page++;
		}
	}

	private void processItems(JSONArray items, HashMap<Long, OmekaTitle> existingTitles) {
		for (int i = 0; i < items.length(); i++) {
			if (passWasStopped) {
				return;
			}
			JSONObject item = items.optJSONObject(i);
			if (item == null) {
				continue;
			}
			processItem(item, existingTitles);
		}
	}

	private void processItem(JSONObject item, HashMap<Long, OmekaTitle> existingTitles) {
		try {
			long omekaId = getItemId(item);
			boolean alreadyProcessedThisRun = !processedOmekaIds.add(omekaId);
			if (alreadyProcessedThisRun) {
				return;
			}
			logEntry.incNumProducts(1);
			OmekaTitle existingTitle = existingTitles.get(omekaId);
			boolean isNewTitle = existingTitle == null;
			if (!isNewTitle) {
				existingTitle.setFoundInExport(true);
			}

			String publicFlagKey = OmekaMetadata.isClassicItem(item) ? "public" : PUBLIC_FLAG_KEY;
			boolean isPublic = item.optBoolean(publicFlagKey, true);
			if (!isPublic) {
				skipPrivateItem(existingTitle);
				return;
			}

			String rawItem = item.toString();
			checksumCalculator.reset();
			checksumCalculator.update(rawItem.getBytes(StandardCharsets.UTF_8));
			long rawChecksum = checksumCalculator.getValue();
			long rawResponseLength = rawItem.length();

			boolean titleWasDeleted = !isNewTitle && existingTitle.isDeleted();
			boolean titleChanged = !isNewTitle && (existingTitle.getChecksum() != rawChecksum || existingTitle.getRawResponseLength() != rawResponseLength);

			boolean titleIsUnchanged = !isNewTitle && !titleChanged && !titleWasDeleted;
			boolean skipUnchangedTitle = titleIsUnchanged && passType != PassType.FULL_RELOAD;
			if (skipUnchangedTitle) {
				updateLastSeenStmt.setLong(1, startTimeForLogging);
				updateLastSeenStmt.setLong(2, existingTitle.getId());
				updateLastSeenStmt.executeUpdate();
				logEntry.incSkipped();
				return;
			}

			boolean hasPrivateTitle = OmekaMetadata.hasPrivateValue(item, "dcterms:title");
			if (hasPrivateTitle) {
				item.remove("o:title");
			}
			OmekaMetadata.removePrivateValues(item);
			boolean mediaAttached = attachMedia(item);
			if (!mediaAttached) {
				return;
			}
			JSONObject primaryMedia = item.optJSONObject(PRIMARY_MEDIA_KEY);
			String mediaType = OmekaMetadata.getPrimaryMediaType(primaryMedia);
			String thumbnailUrl = getThumbnailUrl(primaryMedia);
			String rawResponse = item.toString();

			String title = getTitleForItem(item);

			long checksumToStore = mediaReadWasShort ? 0 : rawChecksum;
			if (!isNewTitle) {
				updateTitle(existingTitle.getId(), title, mediaType, thumbnailUrl, checksumToStore, rawResponseLength, rawResponse);
				indexTitle(item, existingTitle.getId());
				return;
			}
			long titleId = addTitle(omekaId, title, mediaType, thumbnailUrl, checksumToStore, rawResponseLength, rawResponse);
			boolean titleWasNotAdded = titleId == -1;
			if (titleWasNotAdded) {
				logEntry.incErrors("Could not add Omeka item " + omekaId + " to the database, did not get the Aspen ID back");
				return;
			}
			indexTitle(item, titleId);
		} catch (DataTruncation e) {
			logEntry.addNote("Omeka item contained invalid data " + OmekaMetadata.escapeHtml(e.toString()));
		} catch (Exception e) {
			logEntry.incErrors("Error processing Omeka item " + OmekaMetadata.escapeHtml(e.toString()));
		}
	}

	private void skipPrivateItem(OmekaTitle existingTitle) throws SQLException {
		logEntry.incSkipped();
		boolean hasActiveTitle = existingTitle != null && !existingTitle.isDeleted();
		if (!hasActiveTitle) {
			return;
		}
		boolean titleWasRemoved = removeTitle(existingTitle.getId());
		if (titleWasRemoved) {
			logEntry.incDeleted();
		}
	}

	private long addTitle(long omekaId, String title, String mediaType, String thumbnailUrl, long rawChecksum, long rawResponseLength, String rawResponse) throws SQLException {
		addTitleStmt.setLong(1, setting.getId());
		addTitleStmt.setLong(2, omekaId);
		addTitleStmt.setString(3, title);
		addTitleStmt.setString(4, mediaType);
		addTitleStmt.setString(5, thumbnailUrl);
		addTitleStmt.setLong(6, rawChecksum);
		addTitleStmt.setLong(7, rawResponseLength);
		addTitleStmt.setString(8, rawResponse);
		addTitleStmt.setLong(9, startTimeForLogging);
		addTitleStmt.executeUpdate();
		ResultSet generatedKeys = addTitleStmt.getGeneratedKeys();
		if (!generatedKeys.next()) {
			return -1;
		}
		logEntry.incAdded();
		return generatedKeys.getLong(1);
	}

	private void updateTitle(long titleId, String title, String mediaType, String thumbnailUrl, long rawChecksum, long rawResponseLength, String rawResponse) throws SQLException {
		updateTitleStmt.setString(1, title);
		updateTitleStmt.setString(2, mediaType);
		updateTitleStmt.setString(3, thumbnailUrl);
		updateTitleStmt.setLong(4, rawChecksum);
		updateTitleStmt.setLong(5, rawResponseLength);
		updateTitleStmt.setString(6, rawResponse);
		updateTitleStmt.setLong(7, startTimeForLogging);
		updateTitleStmt.setLong(8, titleId);
		updateTitleStmt.executeUpdate();
		logEntry.incUpdated();
	}

	private long getItemId(JSONObject item) {
		if (OmekaMetadata.isClassicItem(item)) {
			return item.getLong("id");
		}
		return item.getLong("o:id");
	}

	private String getSortQueryString() {
		if (setting.isClassic()) {
			return "sort_field=id&sort_dir=a";
		}
		return "sort_by=id&sort_order=asc";
	}

	private String getThumbnailUrl(JSONObject primaryMedia) {
		if (primaryMedia == null) {
			return null;
		}
		JSONObject thumbnailUrls = primaryMedia.optJSONObject("o:thumbnail_urls");
		if (thumbnailUrls != null) {
			return AspenStringUtils.trimTo(750, thumbnailUrls.optString("large", null));
		}
		JSONObject fileUrls = primaryMedia.optJSONObject("file_urls");
		if (fileUrls == null) {
			return null;
		}
		return AspenStringUtils.trimTo(750, fileUrls.optString("fullsize", null));
	}

	private String getTitleForItem(JSONObject item) {
		String title = OmekaMetadata.getFirstLiteralText(item, "dcterms:title");
		if (title == null) {
			title = OmekaMetadata.stripHtml(item.optString("o:title", ""));
		}
		boolean titleIsMissing = title.isEmpty() || title.equals("null");
		if (titleIsMissing) {
			return "Untitled";
		}
		return AspenStringUtils.trimTo(750, title);
	}

	private HashSet<String> getItemSetIdsForItem(JSONObject item) {
		if (OmekaMetadata.isClassicItem(item)) {
			return getCollectionIdsForClassicItem(item);
		}
		HashSet<String> itemSetIds = new HashSet<>();
		JSONArray itemSets = item.optJSONArray("o:item_set");
		if (itemSets == null) {
			return itemSetIds;
		}
		for (int i = 0; i < itemSets.length(); i++) {
			JSONObject itemSet = itemSets.optJSONObject(i);
			boolean hasId = itemSet != null && itemSet.has("o:id");
			if (!hasId) {
				continue;
			}
			itemSetIds.add(Long.toString(itemSet.getLong("o:id")));
		}
		return itemSetIds;
	}

	private HashSet<String> getCollectionIdsForClassicItem(JSONObject item) {
		HashSet<String> collectionIds = new HashSet<>();
		JSONObject collection = item.optJSONObject("collection");
		boolean hasCollection = collection != null && collection.has("id");
		if (!hasCollection) {
			return collectionIds;
		}
		collectionIds.add(Long.toString(collection.getLong("id")));
		return collectionIds;
	}

	private boolean attachMedia(JSONObject item) {
		mediaReadWasShort = false;
		if (!hasMedia(item)) {
			item.put(MEDIA_KEY, new JSONArray());
			return true;
		}
		ArrayList<JSONObject> fetchedMediaList = fetchMediaList(item);
		boolean mediaFetchFailed = fetchedMediaList == null;
		if (mediaFetchFailed) {
			return false;
		}
		ArrayList<JSONObject> mediaList = getPublicMedia(fetchedMediaList);
		item.put(MEDIA_KEY, new JSONArray(mediaList));
		JSONObject primaryMedia = selectPrimaryMedia(item, mediaList);
		if (primaryMedia != null) {
			item.put(PRIMARY_MEDIA_KEY, primaryMedia);
		}
		boolean privateMediaWasRemoved = mediaList.size() < fetchedMediaList.size();
		if (privateMediaWasRemoved) {
			item.remove("o:primary_media");
			item.remove("thumbnail_display_urls");
		}
		return true;
	}

	private ArrayList<JSONObject> getPublicMedia(ArrayList<JSONObject> mediaList) {
		ArrayList<JSONObject> publicMedia = new ArrayList<>();
		for (JSONObject media : mediaList) {
			boolean isPrivate = !media.optBoolean(PUBLIC_FLAG_KEY, true);
			if (isPrivate) {
				continue;
			}
			publicMedia.add(media);
		}
		return publicMedia;
	}

	private boolean hasMedia(JSONObject item) {
		if (OmekaMetadata.isClassicItem(item)) {
			JSONObject filesInfo = item.optJSONObject("files");
			return filesInfo != null && filesInfo.optInt("count", 0) > 0;
		}
		JSONArray mediaReferences = item.optJSONArray("o:media");
		return mediaReferences != null && !mediaReferences.isEmpty();
	}

	private ArrayList<JSONObject> fetchMediaList(JSONObject item) {
		if (OmekaMetadata.isClassicItem(item)) {
			return fetchClassicFiles(item);
		}
		return fetchMediaForItem(item);
	}

	private ArrayList<JSONObject> fetchClassicFiles(JSONObject item) {
		long itemId = getItemId(item);
		int expectedFileCount = item.getJSONObject("files").optInt("count", 0);
		ArrayList<JSONObject> cachedFiles = classicFilesByItem.get(itemId);
		boolean cacheHoldsEveryFile = cachedFiles != null && cachedFiles.size() == expectedFileCount;
		if (cacheHoldsEveryFile) {
			return cachedFiles;
		}
		ArrayList<JSONObject> files = new ArrayList<>();
		String queryString = "item=" + itemId + "&per_page=" + ITEMS_PER_PAGE + "&" + CLASSIC_FILE_SORT;
		boolean hadErrors = readPages("/api/files", queryString, page -> addTrimmedMedia(page, files), files::size, expectedFileCount);
		if (hadErrors) {
			logEntry.incErrors("Could not load files for item " + itemId);
			return null;
		}
		mediaReadWasShort = files.size() < expectedFileCount;
		files.sort(this::compareClassicFileOrder);
		return files;
	}

	private ArrayList<JSONObject> fetchMediaForItem(JSONObject item) {
		long itemId = getItemId(item);
		int expectedMediaCount = item.getJSONArray("o:media").length();
		ArrayList<JSONObject> cachedMedia = mediaFromCache(item);
		boolean cacheHoldsEveryMedia = cachedMedia.size() == expectedMediaCount;
		if (cacheHoldsEveryMedia) {
			return cachedMedia;
		}
		ArrayList<JSONObject> mediaList = new ArrayList<>();
		String queryString = "item_id=" + itemId + "&per_page=" + ITEMS_PER_PAGE + "&sort_by=id&sort_order=asc";
		boolean hadErrors = readPages("/api/media", queryString, page -> addTrimmedMedia(page, mediaList), mediaList::size, expectedMediaCount);
		if (hadErrors) {
			logEntry.incErrors("Could not load media for item " + itemId);
			return null;
		}
		mediaReadWasShort = mediaList.size() < expectedMediaCount;
		sortByItemMediaOrder(item, mediaList);
		return mediaList;
	}

	private void sortByItemMediaOrder(JSONObject item, ArrayList<JSONObject> mediaList) {
		JSONArray mediaReferences = item.getJSONArray("o:media");
		HashMap<Long, Integer> positionByMediaId = new HashMap<>();
		for (int i = 0; i < mediaReferences.length(); i++) {
			JSONObject reference = mediaReferences.optJSONObject(i);
			if (reference == null) {
				continue;
			}
			positionByMediaId.put(reference.optLong("o:id", -1), i);
		}
		mediaList.sort(Comparator.comparingInt(media -> positionByMediaId.getOrDefault(media.optLong("o:id", -1), Integer.MAX_VALUE)));
	}

	private ArrayList<JSONObject> mediaFromCache(JSONObject item) {
		ArrayList<JSONObject> mediaList = new ArrayList<>();
		JSONArray mediaReferences = item.optJSONArray("o:media");
		if (mediaReferences == null) {
			return mediaList;
		}
		for (int i = 0; i < mediaReferences.length(); i++) {
			JSONObject reference = mediaReferences.optJSONObject(i);
			boolean hasNoId = reference == null || !reference.has("o:id");
			if (hasNoId) {
				continue;
			}
			JSONObject cachedMedia = mediaById.get(reference.getLong("o:id"));
			if (cachedMedia == null) {
				continue;
			}
			mediaList.add(cachedMedia);
		}
		return mediaList;
	}

	private void addTrimmedMedia(JSONArray page, ArrayList<JSONObject> mediaList) {
		for (int i = 0; i < page.length(); i++) {
			JSONObject media = page.optJSONObject(i);
			if (media == null) {
				continue;
			}
			mediaList.add(trimMedia(media));
		}
	}

	private JSONObject selectPrimaryMedia(JSONObject item, ArrayList<JSONObject> mediaList) {
		if (mediaList.isEmpty()) {
			return null;
		}
		long primaryMediaId = getPrimaryMediaId(item);
		boolean noPrimaryDeclared = primaryMediaId == -1;
		if (noPrimaryDeclared) {
			return mediaList.get(0);
		}
		for (JSONObject media : mediaList) {
			if (media.optLong("o:id", -1) == primaryMediaId) {
				return media;
			}
		}
		return mediaList.get(0);
	}

	private void loadMediaCache() {
		String path = setting.isClassic() ? "/api/files" : "/api/media";
		String sortQueryString = setting.isClassic() ? CLASSIC_FILE_SORT : "sort_by=id&sort_order=asc";
		String baseQueryString = "per_page=" + ITEMS_PER_PAGE + "&" + sortQueryString;
		boolean hadErrors = readAllPages(path, baseQueryString, this::cacheMediaList);
		if (hadErrors) {
			mediaById.clear();
			classicFilesByItem.clear();
			if (passWasStopped) {
				return;
			}
			logEntry.addNote("Loading media per item because the bulk media load did not complete");
			return;
		}
		classicFilesByItem.values().forEach(files -> files.sort(this::compareClassicFileOrder));
		int mediaCount = setting.isClassic() ? classicFilesByItem.values().stream().mapToInt(ArrayList::size).sum() : mediaById.size();
		logEntry.addNote("Loaded " + mediaCount + " media records in bulk");
	}

	private void cacheMediaList(JSONArray mediaList) {
		for (int i = 0; i < mediaList.length(); i++) {
			JSONObject media = mediaList.optJSONObject(i);
			if (media == null) {
				continue;
			}
			cacheMedia(media);
		}
	}

	private void cacheMedia(JSONObject media) {
		if (setting.isClassic()) {
			cacheClassicFile(media);
			return;
		}
		if (!media.has("o:id")) {
			return;
		}
		mediaById.put(media.getLong("o:id"), trimMedia(media));
	}

	private void cacheClassicFile(JSONObject file) {
		JSONObject itemReference = file.optJSONObject("item");
		boolean fileHasItem = itemReference != null && itemReference.has("id");
		if (!fileHasItem) {
			return;
		}
		long itemId = itemReference.getLong("id");
		classicFilesByItem.computeIfAbsent(itemId, id -> new ArrayList<>()).add(trimMedia(file));
	}

	private int compareClassicFileOrder(JSONObject file, JSONObject otherFile) {
		long order = file.optLong("order", Long.MAX_VALUE);
		long otherOrder = otherFile.optLong("order", Long.MAX_VALUE);
		if (order != otherOrder) {
			return Long.compare(order, otherOrder);
		}
		return Long.compare(file.optLong("id", Long.MAX_VALUE), otherFile.optLong("id", Long.MAX_VALUE));
	}

	private JSONObject trimMedia(JSONObject media) {
		JSONObject trimmedMedia = new JSONObject();
		for (String key : MEDIA_KEYS_TO_KEEP) {
			if (!media.has(key)) {
				continue;
			}
			trimmedMedia.put(key, media.get(key));
		}
		if (OmekaMetadata.isClassicItem(media)) {
			trimmedMedia.put("element_texts", trimClassicElementTexts(media.optJSONArray("element_texts")));
			return trimmedMedia;
		}
		for (String key : media.keySet()) {
			if (!key.startsWith(DUBLIN_CORE_PREFIX)) {
				continue;
			}
			trimmedMedia.put(key, trimLiteralValues(media.optJSONArray(key)));
		}
		return trimmedMedia;
	}

	private JSONArray trimClassicElementTexts(JSONArray elementTexts) {
		JSONArray trimmedTexts = new JSONArray();
		if (elementTexts == null) {
			return trimmedTexts;
		}
		for (int i = 0; i < elementTexts.length(); i++) {
			JSONObject elementText = elementTexts.optJSONObject(i);
			if (elementText == null) {
				continue;
			}
			JSONObject elementSet = elementText.optJSONObject("element_set");
			JSONObject element = elementText.optJSONObject("element");
			String text = elementText.optString("text", null);
			boolean isComplete = elementSet != null && element != null && text != null && !text.isEmpty();
			if (!isComplete) {
				continue;
			}
			boolean isDublinCore = "Dublin Core".equals(elementSet.optString("name"));
			if (!isDublinCore) {
				continue;
			}
			JSONObject trimmedText = new JSONObject();
			trimmedText.put("element_set", new JSONObject().put("name", elementSet.optString("name")));
			trimmedText.put("element", new JSONObject().put("name", element.optString("name")));
			trimmedText.put("text", text);
			trimmedTexts.put(trimmedText);
		}
		return trimmedTexts;
	}

	private JSONArray trimLiteralValues(JSONArray values) {
		JSONArray trimmedValues = new JSONArray();
		if (values == null) {
			return trimmedValues;
		}
		for (int i = 0; i < values.length(); i++) {
			String literalValue = OmekaMetadata.getPublicLiteralValue(values.optJSONObject(i));
			if (literalValue == null) {
				continue;
			}
			trimmedValues.put(new JSONObject().put("@value", literalValue));
		}
		return trimmedValues;
	}

	private long getPrimaryMediaId(JSONObject item) {
		JSONObject primaryMediaReference = item.optJSONObject("o:primary_media");
		boolean hasPrimaryMedia = primaryMediaReference != null && primaryMediaReference.has("o:id");
		if (!hasPrimaryMedia) {
			return -1;
		}
		return primaryMediaReference.getLong("o:id");
	}

	private String buildApiUrl(String path, String queryString) {
		StringBuilder url = new StringBuilder(setting.getBaseUrl()).append(path);
		String separator = "?";
		if (queryString != null) {
			url.append(separator).append(queryString);
			separator = "&";
		}
		if (setting.hasApiKey()) {
			url.append(separator).append(getAuthQueryString());
		}
		return url.toString();
	}

	private String getAuthQueryString() {
		String encodedCredential = URLEncoder.encode(setting.getApiKeyCredential(), StandardCharsets.UTF_8);
		if (setting.isClassic()) {
			return "key=" + encodedCredential;
		}
		return "key_identity=" + URLEncoder.encode(setting.getApiKeyIdentity(), StandardCharsets.UTF_8) + "&key_credential=" + encodedCredential;
	}

	private String getRedactedUrl(String url) {
		return OmekaMetadata.escapeHtml(url.replaceAll("(key|key_identity|key_credential)=[^&]*", "$1=REDACTED"));
	}

	private String callOmekaWithRetries(String url) {
		if (passWasStopped) {
			lastRequestFailure = "the pass stopped after a request that failed three times";
			return null;
		}
		HttpRequest request = buildRequest(url);
		if (request == null) {
			lastRequestFailure = "invalid URL";
			return null;
		}
		for (int numTries = 0; numTries < 3; numTries++) {
			if (numTries > 0) {
				waitBeforeRetry();
			}
			HttpResponse<String> response = sendRequest(request);
			if (response == null) {
				continue;
			}
			int statusCode = response.statusCode();
			boolean isSuccess = statusCode >= 200 && statusCode < 300;
			if (isSuccess) {
				return response.body();
			}
			lastRequestFailure = "HTTP " + statusCode;
			boolean isRedirect = statusCode >= 300 && statusCode < 400;
			if (isRedirect) {
				lastRequestFailure += ", the extract does not follow redirects, set the Base URL to the final address";
				return null;
			}
			boolean isThrottledOrTimedOut = statusCode == 408 || statusCode == 429;
			boolean isClientError = statusCode >= 400 && statusCode < 500 && !isThrottledOrTimedOut;
			if (isClientError) {
				return null;
			}
		}
		passWasStopped = true;
		return null;
	}

	private static void waitBeforeRetry() {
		try {
			Thread.sleep(60000);
		} catch (InterruptedException e) {
			Thread.currentThread().interrupt();
		}
	}

	private static HttpRequest buildRequest(String url) {
		try {
			return HttpRequest.newBuilder(URI.create(url))
					.timeout(Duration.ofMinutes(5))
					.header("Accept", "application/json")
					.header("User-Agent", "Aspen Discovery")
					.GET()
					.build();
		} catch (IllegalArgumentException e) {
			return null;
		}
	}

	private HttpResponse<String> sendRequest(HttpRequest request) {
		try {
			return HTTP_CLIENT.send(request, HttpResponse.BodyHandlers.ofString());
		} catch (IOException | InterruptedException e) {
			lastRequestFailure = e.getClass().getSimpleName();
			return null;
		}
	}

	private void removeTitlesNotSeenInExport(HashMap<Long, OmekaTitle> existingTitles) {
		long previousListingTime = setting.getLastUpdateOfAllRecords();
		int numTitlesKept = 0;
		for (OmekaTitle existingTitle : existingTitles.values()) {
			boolean titleNeedsNoRemoval = existingTitle.isFoundInExport() || existingTitle.isDeleted();
			if (titleNeedsNoRemoval) {
				continue;
			}
			boolean previousListingHadTitle = existingTitle.getLastSeen() >= previousListingTime;
			if (previousListingHadTitle) {
				numTitlesKept++;
				continue;
			}
			removeUnlistedTitle(existingTitle.getId());
		}
		if (numTitlesKept > 0) {
			logEntry.addNote("Omeka did not list " + numTitlesKept + " titles. They stay until a second listing in a row omits them.");
		}
	}

	private void removeUnlistedTitle(long titleId) {
		try {
			boolean titleWasRemoved = removeTitle(titleId);
			if (!titleWasRemoved) {
				return;
			}
			logEntry.incDeleted();
		} catch (Exception e) {
			logEntry.incErrors("Error removing Omeka title " + titleId, e);
		}
	}

	private boolean removeTitle(long titleId) throws SQLException {
		boolean removedFromIndex = getOpenArchivesIndexer().deleteTitle(titleId);
		if (!removedFromIndex) {
			return false;
		}
		markTitleDeletedStmt.setLong(1, titleId);
		markTitleDeletedStmt.executeUpdate();
		return true;
	}

	private void indexTitle(JSONObject itemDetails, long titleId) {
		if (itemDetails == null) {
			return;
		}
		indexedTitleIds.add(titleId);
		getOpenArchivesIndexer().indexTitle(itemDetails, titleId, getItemId(itemDetails), getTitleForItem(itemDetails), getItemSetIdsForItem(itemDetails));
	}

	private void resetChecksumsOfIndexedTitles() throws SQLException {
		PreparedStatement resetChecksumStmt = aspenConn.prepareStatement("UPDATE omeka_title SET rawChecksum = 0 WHERE id = ?");
		for (Long titleId : indexedTitleIds) {
			resetChecksumStmt.setLong(1, titleId);
			resetChecksumStmt.addBatch();
		}
		resetChecksumStmt.executeBatch();
		resetChecksumStmt.close();
		logEntry.addNote("The index had errors, so the " + indexedTitleIds.size() + " titles of this pass are indexed again in the next pass.");
	}

	private void setLastUpdateTimeForSetting() throws SQLException {
		boolean fullReloadFailed = passType == PassType.FULL_RELOAD && logEntry.hasErrors();
		if (fullReloadFailed) {
			requestFullUpdate();
			return;
		}
		if (indexHadErrors) {
			resetChecksumsOfIndexedTitles();
		}
		if (logEntry.hasErrors()) {
			logEntry.addNote("Keeping the last update time because the extract had errors.");
			return;
		}
		PreparedStatement updateSettingsStmt;
		switch (passType) {
			case FULL_RELOAD:
			case DAILY_SWEEP:
				updateSettingsStmt = aspenConn.prepareStatement("UPDATE omeka_settings SET lastUpdateOfAllRecords = ? WHERE id = ?");
				break;
			default:
				updateSettingsStmt = aspenConn.prepareStatement("UPDATE omeka_settings SET lastUpdateOfChangedRecords = ? WHERE id = ?");
		}
		updateSettingsStmt.setLong(1, startTimeForLogging);
		updateSettingsStmt.setLong(2, setting.getId());
		updateSettingsStmt.executeUpdate();
		updateSettingsStmt.close();
	}

	private OmekaOpenArchivesIndexer getOpenArchivesIndexer() {
		if (openArchivesIndexer != null) {
			return openArchivesIndexer;
		}
		try {
			openArchivesIndexer = new OmekaOpenArchivesIndexer(setting, aspenConn, configIni, logEntry);
		} catch (SQLException e) {
			logEntry.incErrors("Open archives indexer could not be initialized properly", e);
			logEntry.saveResults();
			System.exit(1);
		}
		return openArchivesIndexer;
	}
}
