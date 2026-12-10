{strip}
	<div class="row">
		{foreach from=$mediaFiles item=mediaFile}
			{capture assign=mediaFileName}{if !empty($mediaFile.title)}{$mediaFile.title|escape}{else}{translate text=$mediaFile.format inAttribute=true isPublicFacing=true}{/if}{/capture}
			<div class="col-xs-6 col-sm-4 col-md-3 text-center">
				<a href="{$mediaFile.url|escape}" target="_blank" rel="noopener" aria-label="{$mediaFileName} ({translate text='opens in new window' inAttribute=true isPublicFacing=true})" class="thumbnail">
					{if !empty($mediaFile.thumbnailUrl)}
						<img src="{$mediaFile.thumbnailUrl|escape}" alt="{$mediaFileName}" loading="lazy">
					{else}
						<span class="label label-default">{translate text=$mediaFile.format isPublicFacing=true}</span>
					{/if}
					{if !empty($mediaFile.title)}
						<div class="caption small">{$mediaFile.title|escape}</div>
					{/if}
				</a>
			</div>
		{/foreach}
	</div>
{/strip}
