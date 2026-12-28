package org.aspendiscovery.evergreen_export;

import javax.xml.stream.XMLInputFactory;
import javax.xml.stream.XMLStreamConstants;
import javax.xml.stream.XMLStreamException;
import javax.xml.stream.XMLStreamReader;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;

/** Reads MFHD (holdings) records from Evergreen's supplemental mfhds.xml file. */
class MfhdXmlParser {
	/**
	 * Adds each MFHD record in the file to holdingsByBibId, keyed by the bib record number (901$r).
	 *
	 * @return the number of MFHD records loaded
	 */
	static int parse(InputStream mfhdInputStream, HashMap<String, ArrayList<MfhdInfo>> holdingsByBibId) throws XMLStreamException {
		int numMfhdsLoaded = 0;

		XMLInputFactory xmlInputFactory = XMLInputFactory.newInstance();
		// Guard against XXE - we don't expect or need DTDs/external entities in this file.
		xmlInputFactory.setProperty(XMLInputFactory.SUPPORT_DTD, false);
		xmlInputFactory.setProperty(XMLInputFactory.IS_SUPPORTING_EXTERNAL_ENTITIES, false);
		XMLStreamReader xmlStreamReader = xmlInputFactory.createXMLStreamReader(mfhdInputStream);

		String recordId = null;
		String libraryCode = null;
		String holdingsStatement = null;
		String currentDataFieldTag = null;
		String currentSubfieldCode = null;
		StringBuilder currentSubfieldText = new StringBuilder();
		String holdingsNote = null;
		ArrayList<String[]> links = new ArrayList<>();
		String[] currentLink = null;

		char ind1_852 = ' ', ind2_852 = ' ';
		char ind1_866 = ' ', ind2_866 = '0';

		while (xmlStreamReader.hasNext()) {
			int event = xmlStreamReader.next();
			if (event == XMLStreamConstants.START_ELEMENT) {
				String elementName = xmlStreamReader.getLocalName();
				if (elementName.equals("record")) {
					recordId = null;
					libraryCode = null;
					holdingsStatement = null;
					holdingsNote = null;
					links = new ArrayList<>();
					currentLink = null;
					ind1_852 = ' '; ind2_852 = ' ';
					ind1_866 = ' '; ind2_866 = '0';
				} else if (elementName.equals("datafield")) {
					currentDataFieldTag = xmlStreamReader.getAttributeValue(null, "tag");

					// Helper function to extract first char of indicator attribute
					String attrInd1 = xmlStreamReader.getAttributeValue(null, "ind1");
					String attrInd2 = xmlStreamReader.getAttributeValue(null, "ind2");
					char indicator1 = (attrInd1 != null && !attrInd1.isEmpty()) ? attrInd1.charAt(0) : ' ';
					char indicator2 = (attrInd2 != null && !attrInd2.isEmpty()) ? attrInd2.charAt(0) : ' ';

					if ("852".equals(currentDataFieldTag)) {
						ind1_852 = indicator1;
						ind2_852 = indicator2;
					} else if ("866".equals(currentDataFieldTag)) {
						ind1_866 = indicator1;
						ind2_866 = indicator2;
					} else if ("856".equals(currentDataFieldTag)) {
						char linkIndicator1 = (attrInd1 != null && !attrInd1.isEmpty()) ? attrInd1.charAt(0) : '4';
						char linkIndicator2 = (attrInd2 != null && !attrInd2.isEmpty()) ? attrInd2.charAt(0) : '0';
						//Set current link array using link indicators 1 and 2 and add 3 more slots for the array using null placeholders
						currentLink = new String[]{String.valueOf(linkIndicator1), String.valueOf(linkIndicator2), null, null, null};
					}
				} else if (elementName.equals("subfield")) {
					currentSubfieldCode = xmlStreamReader.getAttributeValue(null, "code");
					currentSubfieldText.setLength(0);
				}
			} else if (event == XMLStreamConstants.CHARACTERS || event == XMLStreamConstants.CDATA) {
				if (currentSubfieldCode != null) {
					currentSubfieldText.append(xmlStreamReader.getText());
				}
			} else if (event == XMLStreamConstants.END_ELEMENT) {
				String elementName = xmlStreamReader.getLocalName();
				if (elementName.equals("subfield")) {
					if ("901".equals(currentDataFieldTag) && "r".equals(currentSubfieldCode)) {
						recordId = currentSubfieldText.toString();
					} else if ("852".equals(currentDataFieldTag) && "b".equals(currentSubfieldCode)) {
						libraryCode = currentSubfieldText.toString();
					} else if ("866".equals(currentDataFieldTag) && "a".equals(currentSubfieldCode)) {
						holdingsStatement = currentSubfieldText.toString();
					} else if ("866".equals(currentDataFieldTag) && "z".equals(currentSubfieldCode)) {
						holdingsNote = currentSubfieldText.toString();
					} else if ("856".equals(currentDataFieldTag)) {
						if ("u".equals(currentSubfieldCode)) {
							currentLink[2] = currentSubfieldText.toString().trim();
						} else if ("y".equals(currentSubfieldCode)) {
							currentLink[3] = currentSubfieldText.toString();
						} else if ("z".equals(currentSubfieldCode)) {
							currentLink[4] = currentSubfieldText.toString();
						}
					}
					currentSubfieldCode = null;
				} else if (elementName.equals("datafield")) {
					if ("856".equals(currentDataFieldTag) && currentLink != null && currentLink[2] != null && !currentLink[2].isEmpty()) {
						links.add(currentLink);
					}
					currentLink = null;
					currentDataFieldTag = null;
				} else if (elementName.equals("record")) {
					if (recordId != null && !recordId.isEmpty()) {
						List<MfhdInfo> list = holdingsByBibId.computeIfAbsent(recordId, k -> new ArrayList<>());

						// Set linkNumber based on current list size + 1 (1-based index per bib)
						MfhdInfo mfhdInfo = new MfhdInfo();
						mfhdInfo.recordId = recordId;
						mfhdInfo.linkNumber = list.size() + 1;
						mfhdInfo.libraryCode = libraryCode;
						mfhdInfo.holdingsStatement = holdingsStatement;
						mfhdInfo.holdingsNote = holdingsNote;
						mfhdInfo.links = links;

						// Assign parsed indicators
						mfhdInfo.ind1_852 = ind1_852;
						mfhdInfo.ind2_852 = ind2_852;
						mfhdInfo.ind1_866 = ind1_866;
						mfhdInfo.ind2_866 = ind2_866;

						list.add(mfhdInfo);
						numMfhdsLoaded++;
					}
				}
			}
		}
		xmlStreamReader.close();

		return numMfhdsLoaded;
	}
}
