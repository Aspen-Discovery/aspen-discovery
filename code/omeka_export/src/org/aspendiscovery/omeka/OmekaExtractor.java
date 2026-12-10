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

	private long getItemId(JSONObject item) {
		if (OmekaMetadata.isClassicItem(item)) {
			return item.getLong("id");
		}
		return item.getLong("o:id");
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
}
