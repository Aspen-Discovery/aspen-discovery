package org.aspendiscovery.evergreen_export;

import org.junit.jupiter.api.Test;

import javax.xml.stream.XMLStreamException;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class MfhdXmlParserTest {
	private final HashMap<String, ArrayList<MfhdInfo>> holdings = new HashMap<>();

	@Test
	void loadsHoldingsWithoutLinks() throws XMLStreamException {
		assertEquals(1, parse(record("1", "STATE", "", "")));

		MfhdInfo mfhd = holdings.get("1").get(0);
		assertEquals("STATE", mfhd.libraryCode);
		assertEquals("v.1-1", mfhd.holdingsStatement);
		assertTrue(mfhd.links.isEmpty());
	}

	@Test
	void loadsLinkAndRecordsAfterIt() throws XMLStreamException {
		String link = field("856", "4", "1", subfield("u", " https://example.com/1 ") + subfield("y", "Online") + subfield("z", "Note"));
		assertEquals(3, parse(record("1", "A", "", "") + record("2", "B", link, "") + record("3", "C", "", "")));

		assertEquals(1, holdings.get("2").get(0).links.size());
		assertArrayEquals(new String[]{"4", "1", "https://example.com/1", "Online", "Note"}, holdings.get("2").get(0).links.get(0));
		assertEquals("v.1-2", holdings.get("2").get(0).holdingsStatement);
		assertEquals("v.1-3", holdings.get("3").get(0).holdingsStatement);
		assertTrue(holdings.get("3").get(0).links.isEmpty());
	}

	@Test
	void loadsEveryLinkOnARecord() throws XMLStreamException {
		String links = field("856", "4", "0", subfield("u", "https://example.com/1")) + field("856", "4", "0", subfield("u", "https://example.com/2"));
		parse(record("1", "A", links, ""));

		assertEquals(2, holdings.get("1").get(0).links.size());
		assertEquals("https://example.com/2", holdings.get("1").get(0).links.get(1)[2]);
	}

	@Test
	void usesDefaultIndicatorsForLinksWithoutThem() throws XMLStreamException {
		parse(record("1", "A", field("856", "", "", subfield("u", "https://example.com/1")), ""));

		assertArrayEquals(new String[]{"4", "0", "https://example.com/1", null, null}, holdings.get("1").get(0).links.get(0));
	}

	@Test
	void skipsLinksWithoutAUrl() throws XMLStreamException {
		assertEquals(1, parse(record("1", "A", field("856", "4", "0", subfield("y", "Online")), "")));

		assertTrue(holdings.get("1").get(0).links.isEmpty());
		assertEquals("v.1-1", holdings.get("1").get(0).holdingsStatement);
	}

	@Test
	void loadsHoldingsNote() throws XMLStreamException {
		parse(record("1", "A", "", subfield("z", "Current year only")));

		assertEquals("Current year only", holdings.get("1").get(0).holdingsNote);
	}

	@Test
	void numbersMultipleHoldingsForTheSameBib() throws XMLStreamException {
		assertEquals(2, parse(record("1", "A", "", "") + record("1", "B", "", "")));

		assertEquals(1, holdings.get("1").get(0).linkNumber);
		assertEquals(2, holdings.get("1").get(1).linkNumber);
		assertEquals("B", holdings.get("1").get(1).libraryCode);
	}

	private int parse(String records) throws XMLStreamException {
		String xml = "<collection xmlns=\"http://www.loc.gov/MARC21/slim\">" + records + "</collection>";
		return MfhdXmlParser.parse(new ByteArrayInputStream(xml.getBytes(StandardCharsets.UTF_8)), holdings);
	}

	private static String record(String bibId, String libraryCode, String links, String extra866Subfields) {
		return "<record>" +
			field("852", " ", " ", subfield("b", libraryCode)) +
			links +
			field("866", " ", "0", subfield("a", "v.1-" + bibId) + extra866Subfields) +
			field("901", " ", " ", subfield("r", bibId)) +
			"</record>";
	}

	private static String field(String tag, String ind1, String ind2, String subfields) {
		return "<datafield tag=\"" + tag + "\" ind1=\"" + ind1 + "\" ind2=\"" + ind2 + "\">" + subfields + "</datafield>";
	}

	private static String subfield(String code, String value) {
		return "<subfield code=\"" + code + "\">" + value + "</subfield>";
	}
}
