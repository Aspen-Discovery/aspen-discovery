{strip}
	{if $recordDriver->getPrimaryAuthor()}
		<div class="row">
			<div class="result-label col-sm-4 col-xs-12">{translate text="Author" isPublicFacing=true}</div>
			<div class="result-value col-sm-8 col-xs-12">
				<a href='/OpenArchives/Results?lookfor=%22{$recordDriver->getPrimaryAuthor()|escape:"url"}%22'>{$recordDriver->getPrimaryAuthor()|escape}</a>
			</div>
		</div>
	{/if}

	{assign var=publicationDetails value=[]}
	{if !empty($showPublicationDetails)}
		{assign var=publicationDetails value=$recordDriver->getPublicationDetails()}
	{/if}
	{if !empty($publicationDetails)}
		<div class="row">
			<div class="result-label col-sm-4 col-xs-12">{translate text='Published' isPublicFacing=true}</div>
			<div class="result-value col-sm-8 col-xs-12">
				{implode subject=$publicationDetails glue=", "}
			</div>
		</div>
	{/if}

	{if !empty($showFormats)}
		<div class="row">
			<div class="result-label col-sm-4 col-xs-12">{translate text='Format' isPublicFacing=true}</div>
			<div class="result-value col-sm-8 col-xs-12">
				{implode subject=$recordDriver->getFormats() glue=", " translate=true isPublicFacing=true}
			</div>
		</div>
	{/if}

	<div class="row">
		<div class="result-label col-sm-4 col-xs-12">{translate text='Status' isPublicFacing=true}</div>
		<div class="result-value col-sm-8 col-xs-12 result-value-bold statusValue {$holdingsSummary.class}" id="statusValue">{translate text=$holdingsSummary.status isPublicFacing=true}</div>
	</div>
{/strip}
