{strip}
	<div class="col-xs-12">
		<h1>
			{$recordDriver->getTitle()|removeTrailingPunctuation|escape}
			{if $recordDriver->getFormats()}
				<br><small>({implode subject=$recordDriver->getFormats() glue=", " translate=true isPublicFacing=true})</small>
			{/if}
		</h1>

		<div class="row">
			<div class="col-xs-4 col-sm-5 col-md-4 col-lg-3 text-center">
				{if $disableCoverArt != 1}
					<div id="recordCover" class="text-center row">
						<a href="#" onclick="return AspenDiscovery.Omeka.getLargeCover('{$recordDriver->getUniqueID()}')"><img alt="{translate text='View larger cover image' inAttribute=true isPublicFacing=true}" class="img-thumbnail{if $useOriginalCoverUrls} use-original-covers{/if} {$coverStyle}" src="{$recordDriver->getBookcoverUrl('medium')}"></a>
					</div>
				{/if}
			</div>

			<div id="main-content" class="col-xs-8 col-sm-7 col-md-8 col-lg-9">

				{if !empty($error)}
					<div class="row">
						<div class="alert alert-danger">
							{$error}
						</div>
					</div>
				{/if}

				<div class="row">
					<div id="record-details-column" class="col-xs-12 col-sm-9">
						{include file="Omeka/view-title-details.tpl"}
					</div>

					{if !empty($actions)}
					<div id="recordTools" class="col-xs-12 col-sm-6 col-md-3">
						<div class="btn-toolbar">
							<div class="btn-group btn-group-vertical btn-block">
								{foreach from=$actions item=curAction}
									<a href="{$curAction.url}" {if !empty($curAction.target)}target="{$curAction.target}"{/if} class="btn btn-sm {if empty($curAction.btnType)}btn-action{else}{$curAction.btnType}{/if} btn-wrap" {if !empty($curAction.alt)}title="{$curAction.alt|escape}"{/if} {if !empty($curAction.target)}aria-label="{translate text=$curAction.title inAttribute=true isPublicFacing=true} ({translate text='opens in new window' inAttribute=true isPublicFacing=true})"{/if}>{translate text=$curAction.title isPublicFacing=true}</a>
								{/foreach}
							</div>
						</div>
					</div>
					{/if}
				</div>

			</div>
		</div>

		<div class="row">
			{include file=$moreDetailsTemplate}
		</div>
	</div>
{/strip}
