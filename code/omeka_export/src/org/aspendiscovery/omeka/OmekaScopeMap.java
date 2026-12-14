package org.aspendiscovery.omeka;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;

class OmekaScopeMap {
	private static final long PARENT_LIBRARY_SCOPES = -1;

	private static class OmekaScope {
		long settingId;
		boolean includeAllItemSets;
		final HashSet<String> itemSetIds = new HashSet<>();

		boolean includesItem(long itemSettingId, HashSet<String> itemItemSetIds) {
			if (settingId != itemSettingId) {
				return false;
			}
			if (includeAllItemSets) {
				return true;
			}
			for (String itemSetId : itemItemSetIds) {
				if (itemSetIds.contains(itemSetId)) {
					return true;
				}
			}
			return false;
		}
	}

	private final HashMap<Long, OmekaScope> omekaScopes = new HashMap<>();
	private final HashMap<Long, HashSet<Long>> omekaScopeIdsByLibrary = new HashMap<>();
	private final HashMap<String, HashSet<Long>> omekaScopeIdsByScopeName = new HashMap<>();

	OmekaScopeMap(Connection aspenConn) throws SQLException {
		loadOmekaScopes(aspenConn);
		loadLibraryScopes(aspenConn);
		loadLocationScopes(aspenConn);
	}

	HashSet<String> getScopeNames(long settingId, HashSet<String> itemSetIds) {
		HashSet<String> scopeNames = new HashSet<>();
		for (Map.Entry<String, HashSet<Long>> scopeNameEntry : omekaScopeIdsByScopeName.entrySet()) {
			if (!anyScopeIncludesItem(scopeNameEntry.getValue(), settingId, itemSetIds)) {
				continue;
			}
			scopeNames.add(scopeNameEntry.getKey());
		}
		return scopeNames;
	}

	private boolean anyScopeIncludesItem(HashSet<Long> omekaScopeIds, long settingId, HashSet<String> itemSetIds) {
		for (Long omekaScopeId : omekaScopeIds) {
			OmekaScope omekaScope = omekaScopes.get(omekaScopeId);
			boolean scopeIncludesItem = omekaScope != null && omekaScope.includesItem(settingId, itemSetIds);
			if (scopeIncludesItem) {
				return true;
			}
		}
		return false;
	}

	private void loadOmekaScopes(Connection aspenConn) throws SQLException {
		PreparedStatement omekaScopesStmt = aspenConn.prepareStatement("SELECT id, settingId, includeAllItemSets, itemSetIds FROM omeka_scopes", ResultSet.TYPE_FORWARD_ONLY, ResultSet.CONCUR_READ_ONLY);
		ResultSet omekaScopesRS = omekaScopesStmt.executeQuery();
		while (omekaScopesRS.next()) {
			OmekaScope omekaScope = new OmekaScope();
			omekaScope.settingId = omekaScopesRS.getLong("settingId");
			omekaScope.includeAllItemSets = omekaScopesRS.getBoolean("includeAllItemSets");
			omekaScope.itemSetIds.addAll(parseItemSetIds(omekaScopesRS.getString("itemSetIds")));
			omekaScopes.put(omekaScopesRS.getLong("id"), omekaScope);
		}
		omekaScopesRS.close();
		omekaScopesStmt.close();
	}

	static HashSet<String> parseItemSetIds(String itemSetIds) {
		HashSet<String> parsedIds = new HashSet<>();
		boolean hasNoItemSetIds = itemSetIds == null || itemSetIds.isBlank();
		if (hasNoItemSetIds) {
			return parsedIds;
		}
		for (String itemSetId : itemSetIds.split(",")) {
			String trimmedId = itemSetId.trim();
			if (trimmedId.isEmpty()) {
				continue;
			}
			parsedIds.add(trimmedId);
		}
		return parsedIds;
	}

	private void loadLibraryScopes(Connection aspenConn) throws SQLException {
		PreparedStatement libraryScopesStmt = aspenConn.prepareStatement("SELECT library.libraryId, library.subdomain, library_omeka_scopes.omekaScopeId FROM library_omeka_scopes INNER JOIN library ON library.libraryId = library_omeka_scopes.libraryId", ResultSet.TYPE_FORWARD_ONLY, ResultSet.CONCUR_READ_ONLY);
		ResultSet libraryScopesRS = libraryScopesStmt.executeQuery();
		while (libraryScopesRS.next()) {
			long omekaScopeId = libraryScopesRS.getLong("omekaScopeId");
			omekaScopeIdsByLibrary.computeIfAbsent(libraryScopesRS.getLong("libraryId"), libraryId -> new HashSet<>()).add(omekaScopeId);
			addScopeIds(libraryScopesRS.getString("subdomain"), omekaScopeId);
		}
		libraryScopesRS.close();
		libraryScopesStmt.close();
	}

	private void loadLocationScopes(Connection aspenConn) throws SQLException {
		PreparedStatement locationScopesStmt = aspenConn.prepareStatement("SELECT location.libraryId, location.code, location.subLocation, location_omeka_scopes.omekaScopeId FROM location_omeka_scopes INNER JOIN location ON location.locationId = location_omeka_scopes.locationId", ResultSet.TYPE_FORWARD_ONLY, ResultSet.CONCUR_READ_ONLY);
		ResultSet locationScopesRS = locationScopesStmt.executeQuery();
		while (locationScopesRS.next()) {
			String scopeName = getLocationScopeName(locationScopesRS.getString("code"), locationScopesRS.getString("subLocation"));
			long omekaScopeId = locationScopesRS.getLong("omekaScopeId");
			if (omekaScopeId == PARENT_LIBRARY_SCOPES) {
				addLibraryScopeIds(scopeName, locationScopesRS.getLong("libraryId"));
				continue;
			}
			addScopeIds(scopeName, omekaScopeId);
		}
		locationScopesRS.close();
		locationScopesStmt.close();

		PreparedStatement inheritingLocationsStmt = aspenConn.prepareStatement("SELECT libraryId, code, subLocation FROM location WHERE includeLibraryRecordsToInclude = 1", ResultSet.TYPE_FORWARD_ONLY, ResultSet.CONCUR_READ_ONLY);
		ResultSet inheritingLocationsRS = inheritingLocationsStmt.executeQuery();
		while (inheritingLocationsRS.next()) {
			String scopeName = getLocationScopeName(inheritingLocationsRS.getString("code"), inheritingLocationsRS.getString("subLocation"));
			addLibraryScopeIds(scopeName, inheritingLocationsRS.getLong("libraryId"));
		}
		inheritingLocationsRS.close();
		inheritingLocationsStmt.close();
	}

	private static String getLocationScopeName(String code, String subLocation) {
		boolean hasSubLocation = subLocation != null && !subLocation.isEmpty();
		if (hasSubLocation) {
			return subLocation;
		}
		return code;
	}

	private void addLibraryScopeIds(String scopeName, long libraryId) {
		HashSet<Long> libraryScopeIds = omekaScopeIdsByLibrary.get(libraryId);
		if (libraryScopeIds == null) {
			return;
		}
		for (Long omekaScopeId : libraryScopeIds) {
			addScopeIds(scopeName, omekaScopeId);
		}
	}

	private void addScopeIds(String scopeName, long omekaScopeId) {
		if (scopeName == null) {
			return;
		}
		String cleanScopeName = scopeName.replaceAll("[^a-zA-Z0-9_]", "").toLowerCase();
		omekaScopeIdsByScopeName.computeIfAbsent(cleanScopeName, name -> new HashSet<>()).add(omekaScopeId);
	}
}
