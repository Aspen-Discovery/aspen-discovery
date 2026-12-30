package org.aspen_discovery.reindexer;

import org.apache.logging.log4j.LogManager;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.marc4j.marc.MarcFactory;
import org.marc4j.marc.Record;

import java.util.Collections;

class TargetAudienceParserTest {
	private static final String BOOK_LEADER = "01837nam a22003731a 4500";

	@ParameterizedTest(name = "{3}")
	@CsvSource({
		"'m|||||o||m||||||||', '261209s2024    xxu||||bo|||| ||||||eng d', B, 'Fill character in 006 uses 008 primary audience'",
		"'m|||||o||m||||||||', '261209s2012    xxu||||co|||| ||||||eng d', C, 'Fill character in 006 uses 008 pre-adolescent audience'",
		"'m|||||o||m||||||||', '261209s2023    xxu||||do|||| ||||||eng d', D, 'Fill character in 006 uses 008 adolescent audience'",
		"'m|||||o||m||||||||', '261209s2021    xxu||||eo|||| ||||||eng d', E, 'Fill character in 006 uses 008 adult audience'",
		"'m     o  d        ', '261209s2012    xxu||||co|||| ||||||eng d', C, 'Blank 006 uses 008 audience'",
		"'m    eo  d        ', '261209s2012    xxu||||co|||| ||||||eng d', E, 'Coded 006 is used before the 008'",
		"'m|||||o||m||||||||', '261209s2012    xxu|||||o|||| ||||||eng d', |, 'Fill character in both fields stays uncoded'",
		"'m|||||o||m||||||||', '261209s2012    xxu|||| o|||| ||||||eng d', Unknown, 'Fill character in 006 and blank 008 is unknown'",
		"'m|||||o||m||||||||', , Unknown, 'Fill character in 006 without an 008 is unknown'",
		", '261209s2012    xxu||||jo|||| ||||||eng d', J, 'No 006 uses 008 audience'",
		", , Unknown, 'No 006 or 008 is unknown'"
	})
	void testTargetAudience(String ohOhSix, String ohOhEight, String expectedAudience, String description) {
		Assertions.assertEquals(Collections.singleton(expectedAudience), TargetAudienceParser.getTargetAudienceCodes(null, createRecord(BOOK_LEADER, ohOhSix, ohOhEight), "Unknown", LogManager.getLogger()), description);
	}

	@ParameterizedTest(name = "{0} is {1}")
	@CsvSource({
		"01837nam a22003731a 4500, C",
		"01837cas a22003731a 4500, General"
	})
	void testUnknownAudienceLabelIsUsedForSerials(String leader, String expectedAudience) {
		Record record = createRecord(leader, "m|||||o||m||||||||", "261209s2012    xxu||||co|||| ||||||eng d");
		Assertions.assertEquals(Collections.singleton(expectedAudience), TargetAudienceParser.getTargetAudienceCodes(null, record, "General", LogManager.getLogger()));
	}

	private static Record createRecord(String leader, String ohOhSix, String ohOhEight) {
		MarcFactory factory = MarcFactory.newInstance();
		Record record = factory.newRecord(leader);
		if (ohOhSix != null) {
			record.addVariableField(factory.newControlField("006", ohOhSix));
		}
		if (ohOhEight != null) {
			record.addVariableField(factory.newControlField("008", ohOhEight));
		}
		return record;
	}
}
