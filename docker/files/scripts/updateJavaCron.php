<?php
/**
 * Rewrites the Java entries of a crontab to start them through runJavaProcess.php, so they get the JVM options from
 * the [JavaProcesses] section of config.ini (DIS-3191).
 *
 * cron.sh runs it on every start on the crontab it builds from docker/files/cron/crontab and conf/crontab_local,
 * before installing it, so plain java -jar entries in crontab_local are started the same way. It only changes plain
 * java -jar entries, so running it again makes no changes.
 *
 * Usage: php updateJavaCron.php <crontab file>
 */

require_once __DIR__ . '/../logger/DockerLogger.php';
require_once __DIR__ . '/../../../code/web/sys/Utils/JavaProcessUtils.php';
DockerLogger::init('CRON');

$cronFile = $argv[1] ?? '';
if ($cronFile === '' || !is_file($cronFile)) {
	DockerLogger::warn("Crontab not found, not updating Java entries: $cronFile");
	exit(0);
}

$lines = file($cronFile);
$changed = false;
foreach ($lines as $i => $line) {
	$newLine = JavaProcessUtils::rewriteCronLine($line);
	if ($newLine !== $line) {
		DockerLogger::info('Updated cron entry to use runJavaProcess.php: ' . trim($newLine));
		$lines[$i] = $newLine;
		$changed = true;
	} elseif (JavaProcessUtils::isCustomJavaCronLine($line)) {
		DockerLogger::warn('Cron entry starts java with its own options, not updated; move them to [JavaProcesses] in config.ini: ' . trim($line));
	}
}

if ($changed && file_put_contents($cronFile, implode('', $lines)) === false) {
	DockerLogger::error("Could not write $cronFile");
}
