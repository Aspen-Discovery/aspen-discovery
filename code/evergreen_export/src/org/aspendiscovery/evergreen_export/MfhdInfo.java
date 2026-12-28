package org.aspendiscovery.evergreen_export;

import java.util.ArrayList;

/** A single MFHD (holdings) record loaded from the supplemental mfhds.xml file. */
class MfhdInfo {
	char ind1_852;
	char ind2_852;
	char ind1_866;
	char ind2_866;
	int linkNumber;          	// incremental value used for subfield $6
	String recordId;			//From 901$r in mfhds.xml
	String libraryCode;        //From 852$b in mfhds.xml
	String holdingsStatement;  //From 866$a in mfhds.xml
	String holdingsNote;		//From 866$z
	ArrayList<String[]> links = new ArrayList<>(); //From 856: ind1, ind2, $u, $y, $z
}
