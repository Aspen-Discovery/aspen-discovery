<form id="batchUpdateHolidaysForm" class="form-horizontal" role="form">
	<div class="form-group">
		<label for="holidayInformation" class="col-xs-12">{translate text="Paste Data from Sierra Below" isAdminFacing=true}</label>
		<div class="col-xs-12">
			<textarea type="text" id="holidayInformation" name="holidayInformation" class="form-control"></textarea>
			<div class="help-block">{translate text="Each line needs a code and a date (MM/DD) or day of the week (sun, mon, etc.). A code matches exactly unless it uses * (any characters) or ? (any one character). Use ????? for all." isAdminFacing=true}</div>
		</div>
	</div>
	<div class="form-group">
		<label for="holidayYear" class="col-xs-12">{translate text="Year for Dates Without a Year" isAdminFacing=true}</label>
		<div class="col-xs-12">
			<input type="number" id="holidayYear" name="holidayYear" class="form-control" min="2000" max="2100" step="1" value="{$smarty.now|date_format:'%Y'}">
		</div>
	</div>
</form>
