package org.aspen_discovery.reindexer;

import org.apache.logging.log4j.Logger;
import org.marc4j.marc.ControlField;
import org.marc4j.marc.Record;

import java.util.LinkedHashSet;
import java.util.Set;

/**
 * Reads the untranslated target audience codes from the fixed fields of a MARC record.
 */
class TargetAudienceParser {
	/**
	 * Get the target audience from 006/05, or from 008/22 if the 006 does not have an audience.
	 *
	 * @param groupedWork          The work to add debug messages to, can be null
	 * @param record               The MARC record to read
	 * @param unknownAudienceLabel The value to return if the record does not have an audience
	 * @param logger               The logger to write errors to
	 * @return The audience codes in upper case, or the unknown audience label
	 */
	static Set<String> getTargetAudienceCodes(AbstractGroupedWorkSolr groupedWork, Record record, String unknownAudienceLabel, Logger logger) {
		Set<String> targetAudiences = new LinkedHashSet<>();
		try {
			String leader = record.getLeader().toString();

			ControlField ohOhEightField = (ControlField) record.getVariableField(8);
			ControlField ohOhSixField = (ControlField) record.getVariableField(6);

			// check the Leader at position 6 to determine the type of field
			char recordType = Character.toUpperCase(leader.charAt(6));
			char bibLevel = Character.toUpperCase(leader.charAt(7));
			// Figure out what material type the record is
			if ((recordType == 'A' || recordType == 'T')
					&& (bibLevel == 'A' || bibLevel == 'C' || bibLevel == 'D' || bibLevel == 'M') /* Books */
					|| (recordType == 'M') /* Computer Files */
					|| (recordType == 'C' || recordType == 'D' || recordType == 'I' || recordType == 'J') /* Music */
					|| (recordType == 'G' || recordType == 'K' || recordType == 'O' || recordType == 'R') /* Visual Materials */
					) {
				char targetAudienceChar;
				if (ohOhSixField != null && ohOhSixField.getData().length() > 5) {
					targetAudienceChar = Character.toUpperCase(ohOhSixField.getData().charAt(5));
					// A fill character (|) means no attempt was made to code the audience, so check the 008 instead
					if (targetAudienceChar != ' ' && targetAudienceChar != '|') {
						targetAudiences.add(Character.toString(targetAudienceChar));
						if (groupedWork != null && groupedWork.isDebugEnabled()) {groupedWork.addDebugMessage("Target audience determined by 006/5", 2);}
					}
				}
				if (targetAudiences.isEmpty() && ohOhEightField != null && ohOhEightField.getData().length() > 22) {
					targetAudienceChar = Character.toUpperCase(ohOhEightField.getData().charAt(22));
					if (targetAudienceChar != ' ') {
						targetAudiences.add(Character.toString(targetAudienceChar));
						if (groupedWork != null && groupedWork.isDebugEnabled()) {groupedWork.addDebugMessage("Target audience determined by 008/22", 2);}
					}
				} else if (targetAudiences.isEmpty()) {
					targetAudiences.add(unknownAudienceLabel);
					if (groupedWork != null && groupedWork.isDebugEnabled()) {groupedWork.addDebugMessage("Target audience " + unknownAudienceLabel + " because 006/5 and 008/22 did not exist", 2);}
				}
			} else {
				if (groupedWork != null && groupedWork.isDebugEnabled()) {groupedWork.addDebugMessage("Target audience unknown based on Leader 6/7", 2);}
				targetAudiences.add(unknownAudienceLabel);
			}
		} catch (Exception e) {
			// leader not long enough to get target audience
			logger.debug("ERROR in getTargetAudience ", e);
			targetAudiences.add(unknownAudienceLabel);
		}

		if (targetAudiences.isEmpty()) {
			if (groupedWork != null && groupedWork.isDebugEnabled()) {groupedWork.addDebugMessage("Target audience is " + unknownAudienceLabel + " because 006/5 and 008/22 were both blank", 2);}
			targetAudiences.add(unknownAudienceLabel);
		}
		return targetAudiences;
	}
}
