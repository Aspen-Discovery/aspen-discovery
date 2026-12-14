package org.aspendiscovery.omeka;

import org.apache.logging.log4j.Logger;
import org.apache.solr.client.solrj.SolrQuery;
import org.apache.solr.client.solrj.SolrServerException;
import org.apache.solr.client.solrj.impl.ConcurrentUpdateHttp2SolrClient;
import org.apache.solr.client.solrj.impl.Http2SolrClient;
import org.apache.solr.client.solrj.response.FacetField;
import org.apache.solr.common.SolrInputDocument;
import org.ini4j.Ini;
import org.json.JSONObject;

import java.io.IOException;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Date;
import java.util.HashSet;
import java.util.concurrent.atomic.AtomicReference;

class OmekaOpenArchivesIndexer {
	private static final String PRIMARY_MEDIA_KEY = "aspen:primaryMedia";

	private final OmekaSetting setting;
	private final OmekaExportLogEntry logEntry;
	private final OmekaScopeMap scopeMap;
	private final String collectionId;
	private final long sourceCollection;

	private final Http2SolrClient http2Client;
	private final ErrorTrackingUpdateClient updateServer;
	private boolean hadIndexErrors = false;

	private final PreparedStatement getRecordForTitleStmt;
	private final PreparedStatement addRecordStmt;
	private final PreparedStatement updateRecordStmt;
	private final PreparedStatement deleteRecordForTitleStmt;

	OmekaOpenArchivesIndexer(OmekaSetting setting, Connection aspenConn, Ini configIni, OmekaExportLogEntry logEntry) throws SQLException {
		this.setting = setting;
		this.logEntry = logEntry;
		scopeMap = new OmekaScopeMap(aspenConn);
		collectionId = getCollectionId(setting.getId());
		sourceCollection = -setting.getId();

		http2Client = new Http2SolrClient.Builder().build();
		ConcurrentUpdateHttp2SolrClient.Builder updateServerBuilder = new ConcurrentUpdateHttp2SolrClient.Builder(getSolrUrl(configIni), http2Client)
				.withThreadCount(1)
				.withQueueSize(25);
		updateServer = new ErrorTrackingUpdateClient(updateServerBuilder);

		getRecordForTitleStmt = aspenConn.prepareStatement("SELECT id, permanentUrl FROM open_archives_record WHERE omekaTitleId = ?", ResultSet.TYPE_FORWARD_ONLY, ResultSet.CONCUR_READ_ONLY);
		addRecordStmt = aspenConn.prepareStatement("INSERT INTO open_archives_record (sourceCollection, permanentUrl, lastSeen, omekaTitleId) VALUES (?, ?, ?, ?)", PreparedStatement.RETURN_GENERATED_KEYS);
		updateRecordStmt = aspenConn.prepareStatement("UPDATE open_archives_record SET sourceCollection = ?, permanentUrl = ?, lastSeen = ? WHERE id = ?");
		deleteRecordForTitleStmt = aspenConn.prepareStatement("DELETE FROM open_archives_record WHERE omekaTitleId = ?");
	}

	private static class ErrorTrackingUpdateClient extends ConcurrentUpdateHttp2SolrClient {
		private final AtomicReference<Throwable> firstError = new AtomicReference<>();

		ErrorTrackingUpdateClient(Builder builder) {
			super(builder);
		}

		@Override
		public void handleError(Throwable error) {
			firstError.compareAndSet(null, error);
		}

		Throwable getFirstError() {
			return firstError.get();
		}
	}

	private static class StoredRecord {
		final long id;
		final String permanentUrl;

		StoredRecord(long id, String permanentUrl) {
			this.id = id;
			this.permanentUrl = permanentUrl;
		}
	}

	private void recordIndexError(String message, Throwable error) {
		hadIndexErrors = true;
		logEntry.incErrors(message + " " + OmekaMetadata.escapeHtml(error.toString()));
	}

	boolean hadIndexErrors() {
		return hadIndexErrors;
	}

	private static String getCollectionId(long settingId) {
		return "omeka_" + settingId;
	}

	static void deleteRecordsOfMissingSettings(Connection aspenConn, Ini configIni, Logger logger) {
		HashSet<String> existingCollectionIds = new HashSet<>();
		try {
			PreparedStatement getSettingIdsStmt = aspenConn.prepareStatement("SELECT id FROM omeka_settings", ResultSet.TYPE_FORWARD_ONLY, ResultSet.CONCUR_READ_ONLY);
			ResultSet settingIdsRS = getSettingIdsStmt.executeQuery();
			while (settingIdsRS.next()) {
				existingCollectionIds.add(getCollectionId(settingIdsRS.getLong("id")));
			}
			settingIdsRS.close();
			getSettingIdsStmt.close();
		} catch (SQLException e) {
			logger.error("Could not load the Omeka settings to remove the records of deleted settings", e);
			return;
		}
		Http2SolrClient solrClient = new Http2SolrClient.Builder(getSolrUrl(configIni)).build();
		try {
			SolrQuery indexedCollectionsQuery = new SolrQuery("collection_id:omeka_*");
			indexedCollectionsQuery.setRows(0);
			indexedCollectionsQuery.addFacetField("collection_id");
			indexedCollectionsQuery.setFacetMinCount(1);
			indexedCollectionsQuery.setFacetLimit(-1);
			boolean deletedRecords = false;
			for (FacetField.Count indexedCollection : solrClient.query(indexedCollectionsQuery).getFacetField("collection_id").getValues()) {
				if (existingCollectionIds.contains(indexedCollection.getName())) {
					continue;
				}
				solrClient.deleteByQuery("collection_id:\"" + indexedCollection.getName() + "\"");
				deletedRecords = true;
			}
			if (deletedRecords) {
				solrClient.commit();
			}
		} catch (SolrServerException | IOException | RuntimeException e) {
			logger.error("Could not remove the open archives records of deleted Omeka settings", e);
		} finally {
			solrClient.close();
		}
	}

	private static String getSolrUrl(Ini configIni) {
		String solrHost = getIndexSetting(configIni, "solrHost", "localhost");
		String solrPort = getIndexSetting(configIni, "solrPort", "8080");
		return "http://" + solrHost + ":" + solrPort + "/solr/open_archives";
	}

	private static String getIndexSetting(Ini configIni, String key, String defaultValue) {
		String indexValue = configIni.get("Index", key);
		boolean hasIndexValue = indexValue != null && !indexValue.isEmpty();
		if (hasIndexValue) {
			return indexValue;
		}
		String reindexValue = configIni.get("Reindex", key);
		boolean hasReindexValue = reindexValue != null && !reindexValue.isEmpty();
		if (hasReindexValue) {
			return reindexValue;
		}
		return defaultValue;
	}

	void indexTitle(JSONObject itemDetails, long titleId, long omekaId, String title, HashSet<String> itemSetIds) {
		String publicUrl = setting.getPublicUrl(omekaId);
		try {
			long recordId = getOrCreateRecordId(titleId, publicUrl);
			updateServer.add(buildDocument(itemDetails, titleId, recordId, publicUrl, title, itemSetIds));
		} catch (SQLException e) {
			recordIndexError("Error saving the open archives record for Omeka title " + titleId, e);
		} catch (SolrServerException | IOException | RuntimeException e) {
			recordIndexError("Error adding Omeka title " + titleId + " to the open archives index", e);
		}
	}

	boolean deleteTitle(long titleId) {
		try {
			StoredRecord storedRecord = findRecord(titleId);
			if (storedRecord == null) {
				return true;
			}
			updateServer.deleteByQuery("id:\"" + storedRecord.id + "\"");
			deleteRecordForTitleStmt.setLong(1, titleId);
			deleteRecordForTitleStmt.executeUpdate();
			return true;
		} catch (SQLException | SolrServerException | IOException | RuntimeException e) {
			logEntry.incErrors("Error removing Omeka title " + titleId + " from the open archives index " + OmekaMetadata.escapeHtml(e.toString()));
			return false;
		}
	}

	void close() {
		try {
			updateServer.commit(false, false, true);
		} catch (SolrServerException | IOException | RuntimeException e) {
			recordIndexError("Error committing the open archives index", e);
		}
		Throwable updateError = updateServer.getFirstError();
		if (updateError != null) {
			recordIndexError("Error sending Omeka titles to the open archives index", updateError);
		}
		try {
			getRecordForTitleStmt.close();
			addRecordStmt.close();
			updateRecordStmt.close();
			deleteRecordForTitleStmt.close();
		} catch (SQLException e) {
			logEntry.incErrors("Error closing the open archives statements", e);
		}
		releaseClients();
	}

	private void releaseClients() {
		try {
			updateServer.shutdownNow();
			updateServer.close();
		} catch (RuntimeException e) {
			recordIndexError("Error closing the open archives update client", e);
		} finally {
			http2Client.close();
		}
	}

	private long getOrCreateRecordId(long titleId, String publicUrl) throws SQLException, SolrServerException, IOException {
		long now = new Date().getTime() / 1000;
		StoredRecord storedRecord = findRecord(titleId);
		if (storedRecord != null) {
			removeDocumentWithOldUrl(storedRecord, publicUrl);
			updateRecordStmt.setLong(1, sourceCollection);
			updateRecordStmt.setString(2, publicUrl);
			updateRecordStmt.setLong(3, now);
			updateRecordStmt.setLong(4, storedRecord.id);
			updateRecordStmt.executeUpdate();
			return storedRecord.id;
		}
		addRecordStmt.setLong(1, sourceCollection);
		addRecordStmt.setString(2, publicUrl);
		addRecordStmt.setLong(3, now);
		addRecordStmt.setLong(4, titleId);
		addRecordStmt.executeUpdate();
		ResultSet generatedKeys = addRecordStmt.getGeneratedKeys();
		boolean hasGeneratedKey = generatedKeys.next();
		if (!hasGeneratedKey) {
			generatedKeys.close();
			throw new SQLException("Did not get an id back for the open archives record of Omeka title " + titleId);
		}
		long newRecordId = generatedKeys.getLong(1);
		generatedKeys.close();
		return newRecordId;
	}

	private void removeDocumentWithOldUrl(StoredRecord storedRecord, String publicUrl) throws SolrServerException, IOException {
		boolean urlChanged = storedRecord.permanentUrl != null && !storedRecord.permanentUrl.equals(publicUrl);
		if (!urlChanged) {
			return;
		}
		updateServer.deleteByQuery("id:\"" + storedRecord.id + "\"");
	}

	private StoredRecord findRecord(long titleId) throws SQLException {
		getRecordForTitleStmt.setLong(1, titleId);
		ResultSet recordRS = getRecordForTitleStmt.executeQuery();
		StoredRecord storedRecord = recordRS.next() ? new StoredRecord(recordRS.getLong("id"), recordRS.getString("permanentUrl")) : null;
		recordRS.close();
		return storedRecord;
	}

	private SolrInputDocument buildDocument(JSONObject itemDetails, long titleId, long recordId, String publicUrl, String title, HashSet<String> itemSetIds) {
		SolrInputDocument doc = new SolrInputDocument();
		doc.addField("id", Long.toString(recordId));
		doc.addField("identifier", publicUrl);
		doc.addField("aspen_record_id", "omeka:" + titleId);
		doc.addField("collection_id", collectionId);
		doc.addField("collection_name", setting.getName());
		doc.addField("last_indexed", new Date());

		String mediaType = OmekaMetadata.getPrimaryMediaType(itemDetails.optJSONObject(PRIMARY_MEDIA_KEY));
		doc.addField("type", OmekaMetadata.getFormatForMediaType(mediaType));
		doc.addField("title", OmekaMetadata.stripHtml(title));
		doc.addField("creator", OmekaMetadata.getAllLiteralTexts(itemDetails, "dcterms:creator"));
		doc.addField("contributor", OmekaMetadata.getAllLiteralTexts(itemDetails, "dcterms:contributor"));

		HashSet<String> subjects = OmekaMetadata.getAllLiteralTexts(itemDetails, "dcterms:subject");
		if (setting.indexesFileMetadata()) {
			subjects.addAll(OmekaMetadata.splitHtmlValues(OmekaMetadata.getAllMediaLiteralValues(itemDetails, "dcterms:subject")));
			doc.addField("file_text", OmekaMetadata.getAllMediaTexts(itemDetails));
		}
		doc.addField("subject", subjects);

		doc.addField("description", OmekaMetadata.getFirstLiteralText(itemDetails, "dcterms:description"));
		doc.addField("coverage", OmekaMetadata.getAllLiteralTexts(itemDetails, "dcterms:coverage"));
		doc.addField("publisher", OmekaMetadata.getAllLiteralTexts(itemDetails, "dcterms:publisher"));
		doc.addField("format", OmekaMetadata.getAllLiteralTexts(itemDetails, "dcterms:format"));
		doc.addField("language", OmekaMetadata.getFirstLiteralText(itemDetails, "dcterms:language"));
		doc.addField("source", OmekaMetadata.getAllLiteralTexts(itemDetails, "dcterms:source"));
		doc.addField("relation", OmekaMetadata.getAllLiteralTexts(itemDetails, "dcterms:relation"));
		doc.addField("rights", OmekaMetadata.getFirstLiteralText(itemDetails, "dcterms:rights"));
		doc.addField("date_text", OmekaMetadata.getFirstLiteralText(itemDetails, "dcterms:date"));
		doc.addField("geographic", OmekaMetadata.getAllLiteralTexts(itemDetails, "dcterms:spatial"));
		doc.addField("scope_has_related_records", scopeMap.getScopeNames(setting.getId(), itemSetIds));
		return doc;
	}
}
