package org.aspendiscovery.omeka;

import com.turning_leaf_technologies.encryption.EncryptionUtils;
import org.apache.logging.log4j.Logger;

import java.sql.ResultSet;
import java.sql.SQLException;

public class OmekaSetting {
	private final long id;
	private final String name;
	private final String baseUrl;
	private final boolean classic;
	private final String siteSlug;
	private final String apiKeyIdentity;
	private final String apiKeyCredential;
	private final boolean doFullReload;
	private final boolean indexFileMetadata;
	private final long lastUpdateOfChangedRecords;
	private final long lastUpdateOfAllRecords;

	OmekaSetting(ResultSet settingsRS, String serverName, Logger logger) throws SQLException {
		id = settingsRS.getLong("id");
		name = settingsRS.getString("name");
		baseUrl = trimTrailingSlash(settingsRS.getString("baseUrl"));
		classic = "classic".equals(settingsRS.getString("apiVersion"));
		siteSlug = settingsRS.getString("siteSlug");
		apiKeyIdentity = settingsRS.getString("apiKeyIdentity");
		apiKeyCredential = decryptCredential(settingsRS.getString("apiKeyCredential"), serverName, logger);
		doFullReload = settingsRS.getBoolean("runFullUpdate");
		indexFileMetadata = settingsRS.getBoolean("indexFileMetadata");
		lastUpdateOfChangedRecords = settingsRS.getLong("lastUpdateOfChangedRecords");
		lastUpdateOfAllRecords = settingsRS.getLong("lastUpdateOfAllRecords");
	}

	private String decryptCredential(String storedCredential, String serverName, Logger logger) {
		boolean noCredentialStored = storedCredential == null || storedCredential.isEmpty();
		if (noCredentialStored) {
			return null;
		}
		try {
			return EncryptionUtils.decryptString(storedCredential, serverName, null);
		} catch (Exception e) {
			logger.error("Could not decrypt the API key credential for Omeka setting " + id + ", connecting without a key", e);
			return null;
		}
	}

	private static String trimTrailingSlash(String url) {
		if (url == null) {
			return null;
		}
		if (url.endsWith("/")) {
			return url.substring(0, url.length() - 1);
		}
		return url;
	}

	long getId() {
		return id;
	}

	String getName() {
		return name;
	}

	String getBaseUrl() {
		return baseUrl;
	}

	boolean doFullReload() {
		return doFullReload;
	}

	boolean indexesFileMetadata() {
		return indexFileMetadata;
	}

	long getLastUpdateOfChangedRecords() {
		return Math.max(lastUpdateOfChangedRecords, lastUpdateOfAllRecords);
	}

	long getLastUpdateOfAllRecords() {
		return lastUpdateOfAllRecords;
	}

	boolean isClassic() {
		return classic;
	}

	String getPublicUrl(long omekaId) {
		if (classic) {
			return baseUrl + "/items/show/" + omekaId;
		}
		return baseUrl + "/s/" + siteSlug + "/item/" + omekaId;
	}

	boolean hasApiKey() {
		boolean hasCredential = apiKeyCredential != null && !apiKeyCredential.isEmpty();
		if (classic) {
			return hasCredential;
		}
		return apiKeyIdentity != null && !apiKeyIdentity.isEmpty() && hasCredential;
	}

	String getApiKeyIdentity() {
		return apiKeyIdentity;
	}

	String getApiKeyCredential() {
		return apiKeyCredential;
	}
}
