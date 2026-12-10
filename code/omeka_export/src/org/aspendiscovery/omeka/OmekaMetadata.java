package org.aspendiscovery.omeka;

import org.apache.commons.text.StringEscapeUtils;
import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.regex.Pattern;

class OmekaMetadata {
	private static final Pattern HTML_TAG_PATTERN = Pattern.compile("<[^>]+>");
	private static final Pattern ANGLE_BRACKET_PATTERN = Pattern.compile("[<>]");
	private static final Pattern HTML_BREAK_PATTERN = Pattern.compile("(?i)</(li|p|div|tr|h[1-6])>|<br\\s*/?>");
	private static final String MEDIA_KEY = "aspen:media";

	static String getFormatForMediaType(String mediaType) {
		boolean hasNoMediaType = mediaType == null || mediaType.isEmpty();
		if (hasNoMediaType) {
			return "Web Content";
		}
		if (mediaType.startsWith("image/")) {
			return "Photo";
		}
		if (mediaType.equals("application/pdf")) {
			return "PDF";
		}
		if (mediaType.startsWith("audio/")) {
			return "eAudio";
		}
		if (mediaType.startsWith("video/")) {
			return "eVideo";
		}
		return "Web Content";
	}

	static boolean isClassicItem(JSONObject itemDetails) {
		return !itemDetails.has("o:id");
	}

	static String getPrimaryMediaType(JSONObject primaryMedia) {
		if (primaryMedia == null) {
			return null;
		}
		String mediaType = primaryMedia.optString("o:media_type", null);
		if (mediaType != null) {
			return mediaType;
		}
		return primaryMedia.optString("mime_type", null);
	}

	static String getFirstLiteralValue(JSONObject itemDetails, String property) {
		if (isClassicItem(itemDetails)) {
			return getFirstElementText(itemDetails, getClassicElementName(property));
		}
		JSONArray values = itemDetails.optJSONArray(property);
		if (values == null) {
			return null;
		}
		for (int i = 0; i < values.length(); i++) {
			String literalValue = getPublicLiteralValue(values.optJSONObject(i));
			if (literalValue != null) {
				return literalValue;
			}
		}
		return null;
	}

	static String getPublicLiteralValue(JSONObject value) {
		if (value == null) {
			return null;
		}
		if (isPrivateValue(value)) {
			return null;
		}
		String literalValue = value.optString("@value", null);
		boolean hasNoLiteralValue = literalValue == null || literalValue.isEmpty();
		if (hasNoLiteralValue) {
			return null;
		}
		return literalValue;
	}

	private static boolean isPrivateValue(JSONObject value) {
		return !value.optBoolean("is_public", true);
	}

	static boolean hasPrivateValue(JSONObject resource, String property) {
		JSONArray values = resource.optJSONArray(property);
		if (values == null) {
			return false;
		}
		for (int i = 0; i < values.length(); i++) {
			JSONObject value = values.optJSONObject(i);
			boolean isPrivate = value != null && isPrivateValue(value);
			if (isPrivate) {
				return true;
			}
		}
		return false;
	}

	static void removePrivateValues(JSONObject resource) {
		for (String key : new ArrayList<>(resource.keySet())) {
			JSONArray values = resource.optJSONArray(key);
			if (values == null) {
				continue;
			}
			resource.put(key, getPublicValues(values));
		}
	}

	private static JSONArray getPublicValues(JSONArray values) {
		JSONArray publicValues = new JSONArray();
		for (int i = 0; i < values.length(); i++) {
			JSONObject value = values.optJSONObject(i);
			boolean isPrivate = value != null && isPrivateValue(value);
			if (isPrivate) {
				continue;
			}
			publicValues.put(values.get(i));
		}
		return publicValues;
	}

	static HashSet<String> getAllLiteralValues(JSONObject itemDetails, String property) {
		if (isClassicItem(itemDetails)) {
			return getAllElementTexts(itemDetails, getClassicElementName(property));
		}
		HashSet<String> literalValues = new HashSet<>();
		JSONArray values = itemDetails.optJSONArray(property);
		if (values == null) {
			return literalValues;
		}
		for (int i = 0; i < values.length(); i++) {
			String literalValue = getPublicLiteralValue(values.optJSONObject(i));
			if (literalValue == null) {
				continue;
			}
			literalValues.add(literalValue);
		}
		return literalValues;
	}

	static HashSet<String> getAllMediaLiteralValues(JSONObject itemDetails, String property) {
		HashSet<String> values = new HashSet<>();
		for (JSONObject media : getMediaList(itemDetails)) {
			values.addAll(getAllLiteralValues(media, property));
		}
		return values;
	}

	static HashSet<String> getAllMediaTexts(JSONObject itemDetails) {
		HashSet<String> texts = new HashSet<>();
		for (JSONObject media : getMediaList(itemDetails)) {
			texts.addAll(getAllTexts(media));
		}
		return texts;
	}

	private static ArrayList<JSONObject> getMediaList(JSONObject itemDetails) {
		ArrayList<JSONObject> mediaList = new ArrayList<>();
		JSONArray mediaArray = itemDetails.optJSONArray(MEDIA_KEY);
		if (mediaArray == null) {
			return mediaList;
		}
		for (int i = 0; i < mediaArray.length(); i++) {
			JSONObject media = mediaArray.optJSONObject(i);
			if (media == null) {
				continue;
			}
			mediaList.add(media);
		}
		return mediaList;
	}

	private static HashSet<String> getAllTexts(JSONObject resource) {
		if (isClassicItem(resource)) {
			return getAllClassicTexts(resource);
		}
		HashSet<String> texts = new HashSet<>();
		for (String key : resource.keySet()) {
			if (!key.startsWith("dcterms:")) {
				continue;
			}
			for (String value : getAllLiteralValues(resource, key)) {
				texts.add(stripHtml(value));
			}
		}
		return texts;
	}

	private static HashSet<String> getAllClassicTexts(JSONObject resource) {
		HashSet<String> texts = new HashSet<>();
		JSONArray elementTexts = resource.optJSONArray("element_texts");
		if (elementTexts == null) {
			return texts;
		}
		for (int i = 0; i < elementTexts.length(); i++) {
			String text = getPlainText(elementTexts.optJSONObject(i));
			if (text == null) {
				continue;
			}
			texts.add(text);
		}
		return texts;
	}

	private static String getPlainText(JSONObject elementText) {
		if (elementText == null) {
			return null;
		}
		JSONObject elementSet = elementText.optJSONObject("element_set");
		boolean isDublinCore = elementSet != null && "Dublin Core".equals(elementSet.optString("name"));
		if (!isDublinCore) {
			return null;
		}
		String text = stripHtml(elementText.optString("text", ""));
		if (text.isEmpty()) {
			return null;
		}
		return text;
	}

	static String getFirstLiteralText(JSONObject itemDetails, String property) {
		String value = getFirstLiteralValue(itemDetails, property);
		if (value == null) {
			return null;
		}
		String text = stripHtml(value);
		if (text.isEmpty()) {
			return null;
		}
		return text;
	}

	static HashSet<String> getAllLiteralTexts(JSONObject itemDetails, String property) {
		return splitHtmlValues(getAllLiteralValues(itemDetails, property));
	}

	static HashSet<String> splitHtmlValues(HashSet<String> values) {
		LinkedHashSet<String> texts = new LinkedHashSet<>();
		for (String value : values) {
			for (String piece : HTML_BREAK_PATTERN.split(value)) {
				String text = stripHtml(piece);
				if (text.isEmpty()) {
					continue;
				}
				texts.add(text);
			}
		}
		return texts;
	}

	static String escapeHtml(String value) {
		return StringEscapeUtils.escapeHtml4(value);
	}

	static String stripHtml(String value) {
		String withoutTags = HTML_TAG_PATTERN.matcher(value).replaceAll(" ");
		String decoded = StringEscapeUtils.unescapeHtml4(withoutTags);
		String withoutDecodedTags = HTML_TAG_PATTERN.matcher(decoded).replaceAll(" ");
		return ANGLE_BRACKET_PATTERN.matcher(withoutDecodedTags).replaceAll(" ").replaceAll("\\s+", " ").trim();
	}

	private static String getClassicElementName(String property) {
		String localName = property.substring(property.indexOf(':') + 1);
		return Character.toUpperCase(localName.charAt(0)) + localName.substring(1);
	}

	private static String getFirstElementText(JSONObject itemDetails, String elementName) {
		JSONArray elementTexts = itemDetails.optJSONArray("element_texts");
		if (elementTexts == null) {
			return null;
		}
		for (int i = 0; i < elementTexts.length(); i++) {
			String text = getMatchingElementText(elementTexts.optJSONObject(i), elementName);
			if (text != null) {
				return text;
			}
		}
		return null;
	}

	private static HashSet<String> getAllElementTexts(JSONObject itemDetails, String elementName) {
		HashSet<String> texts = new HashSet<>();
		JSONArray elementTexts = itemDetails.optJSONArray("element_texts");
		if (elementTexts == null) {
			return texts;
		}
		for (int i = 0; i < elementTexts.length(); i++) {
			String text = getMatchingElementText(elementTexts.optJSONObject(i), elementName);
			if (text == null) {
				continue;
			}
			texts.add(text);
		}
		return texts;
	}

	private static String getMatchingElementText(JSONObject elementText, String elementName) {
		if (elementText == null) {
			return null;
		}
		JSONObject elementSet = elementText.optJSONObject("element_set");
		boolean isDublinCore = elementSet != null && "Dublin Core".equals(elementSet.optString("name"));
		if (!isDublinCore) {
			return null;
		}
		JSONObject element = elementText.optJSONObject("element");
		boolean matchesElement = element != null && elementName.equalsIgnoreCase(element.optString("name"));
		if (!matchesElement) {
			return null;
		}
		String text = elementText.optString("text", null);
		boolean hasNoText = text == null || text.isEmpty();
		if (hasNoText) {
			return null;
		}
		return text;
	}
}
