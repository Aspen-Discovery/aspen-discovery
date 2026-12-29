AspenDiscovery.Admin = (function () {
	// Loaded once per page and shared by the heading and body font fields.
	var googleFontFamilies = null;
	function getGoogleFontFamilies(fontElement) {
		if (googleFontFamilies === null) {
			googleFontFamilies = $.ajax({url: fontElement.data('families-url'), dataType: 'json', cache: true});
		}
		return googleFontFamilies;
	}

	return {
		showReindexNotes: function (id) {
			AspenDiscovery.Account.ajaxLightbox("/Admin/AJAX?method=getReindexNotes&id=" + id, true);
			return false;
		},
		showCronNotes: function (id) {
			AspenDiscovery.Account.ajaxLightbox("/Admin/AJAX?method=getCronNotes&id=" + id, true);
			return false;
		},
		showCronProcessNotes: function (id) {
			AspenDiscovery.Account.ajaxLightbox("/Admin/AJAX?method=getCronProcessNotes&id=" + id, true);
			return false;
		},
		toggleCronProcessInfo: function (id) {
			$("#cronEntry" + id).toggleClass("expanded collapsed");
			$("#processInfo" + id).toggle();
		},

		showExtractNotes: function (id, source) {
			AspenDiscovery.Account.ajaxLightbox("/Admin/AJAX?method=getExtractNotes&id=" + id + "&source=" + source, true);
			return false;
		},
		updateFontSource: function (fontProperty) {
			var source = $("input[name='" + fontProperty + "-source']:checked").val();
			$("#" + fontProperty + "-default-note").toggle(source === '1');
			$("#" + fontProperty + "-google").toggle(source === '0');
			$("#" + fontProperty + "-upload").toggle(source === '2');
			AspenDiscovery.Admin.loadGoogleFontPreview(fontProperty);
		},
		initFontSuggestions: function (fontProperty) {
			var fontElement = $("#" + fontProperty);
			if (fontElement.prop('readonly')) {
				return;
			}
			var suggestedFonts = fontElement.data('suggestions');
			fontElement.autocomplete({
				source: function (request, response) {
					var term = $.trim(request.term).toLowerCase();
					if (term === '') {
						response(suggestedFonts);
						return;
					}
					getGoogleFontFamilies(fontElement).done(function (families) {
						// Names starting with the text first, then names with a word starting with it.
						var startsWithTerm = [];
						var wordStartsWithTerm = [];
						$.each(families, function (index, family) {
							var name = family.toLowerCase();
							if (name.indexOf(term) === 0) {
								startsWithTerm.push(family);
							} else if (name.indexOf(' ' + term) > 0) {
								wordStartsWithTerm.push(family);
							}
						});
						response(startsWithTerm.concat(wordStartsWithTerm).slice(0, 50));
					}).fail(function () {
						response([]);
					});
				},
				minLength: 0,
				delay: 0,
				open: function () {
					fontElement.autocomplete('widget').css({'max-height': '300px', 'overflow-y': 'auto', 'overflow-x': 'hidden'});
				},
				select: function (event, ui) {
					fontElement.val(ui.item.value);
					AspenDiscovery.Admin.loadGoogleFontPreview(fontProperty);
					return false;
				}
			}).on('focus click', function () {
				if (!fontElement.autocomplete('widget').is(':visible')) {
					fontElement.autocomplete('search', fontElement.val());
				}
			});
		},
		clearGoogleFont: function (fontProperty) {
			$("#" + fontProperty).val('').trigger('focus');
			$('#' + fontProperty + '-warning').hide();
			return false;
		},
		loadGoogleFontPreview: function (fontSelector, fromFieldChange) {
			var fontElement = $("#" + fontSelector);
			var fontName = $.trim(fontElement.val());
			var source = $("input[name='" + fontSelector + "-source']:checked").val();
			var warning = $('#' + fontSelector + '-warning');
			warning.hide();
			if (source !== '0') {
				return;
			}
			if (fontName === '') {
				if (fromFieldChange) {
					warning.text(fontElement.attr('data-empty-message')).show();
				}
				return;
			}
			getGoogleFontFamilies(fontElement).always(function (families) {
				// The name may have changed while the list loaded. If the list fails to load, only the save checks the name.
				if ($.trim(fontElement.val()) !== fontName) {
					return;
				}
				if (Array.isArray(families) && $.inArray(fontName, families) === -1) {
					warning.text(fontElement.attr('data-not-found-message').replace('%fontName%', fontName)).show();
					return;
				}
				$('<link rel="stylesheet" type="text/css">').attr('href', 'https://fonts.googleapis.com/css?family=' + encodeURIComponent(fontName)).appendTo('head');
				$('#' + fontSelector + '-sample-text').css('font-family', '"' + fontName + '"');
			});
		},
		getDefaultColor: function (property, extendedThemeDefault) {
			if (property === 'pageBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#ffffff";
					document.getElementById(property).value = "#ffffff";
				}
			} else if (property === 'bodyBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#ffffff";
					document.getElementById(property).value = "#ffffff";
				}
			} else if (property === 'bodyTextColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#6B6B6B";
					document.getElementById(property).value = "#6B6B6B";
				}
			} else if (property === 'linkColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#3174AF";
					document.getElementById(property).value = "#3174AF";
				}
			} else if (property === 'linkHoverColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#265a87";
					document.getElementById(property).value = "#265a87";
				}
			} else if (property === 'resultLabelColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#44484a";
					document.getElementById(property).value = "#44484a";
				}
			} else if (property === 'resultValueColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#6B6B6B";
					document.getElementById(property).value = "#6B6B6B";
				}
			} else if (property === 'headerBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#f1f1f1";
					document.getElementById(property).value = "#f1f1f1";
				}
			} else if (property === 'headerForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#303030";
					document.getElementById(property).value = "#303030";
				}
			} else if (property === 'breadcrumbsBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#f5f5f5";
					document.getElementById(property).value = "#f5f5f5";
				}
			} else if (property === 'breadcrumbsForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#6B6B6B";
					document.getElementById(property).value = "#6B6B6B";
				}
			} else if (property === 'searchToolsBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#f5f5f5";
					document.getElementById(property).value = "#f5f5f5";
				}
			} else if (property === 'searchToolsBorderColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#e3e3e3";
					document.getElementById(property).value = "#e3e3e3";
				}
			} else if (property === 'searchToolsForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#6B6B6B";
					document.getElementById(property).value = "#6B6B6B";
				}
			} else if (property === 'footerBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#f1f1f1";
					document.getElementById(property).value = "#f1f1f1";
				}
			} else if (property === 'footerForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#303030";
					document.getElementById(property).value = "#303030";
				}
			} else if (property === 'primaryBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#0a7589";
					document.getElementById(property).value = "#0a7589";
				}
			} else if (property === 'primaryForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#ffffff";
					document.getElementById(property).value = "#ffffff";
				}
			} else if (property === 'secondaryBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#de9d03";
					document.getElementById(property).value = "#de9d03";
				}
			} else if (property === 'secondaryForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#303030";
					document.getElementById(property).value = "#303030";
				}
			} else if (property === 'tertiaryBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#de1f0b";
					document.getElementById(property).value = "#de1f0b";
				}
			} else if (property === 'tertiaryForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#000000";
					document.getElementById(property).value = "#000000";
				}
			} else if (property === 'menubarBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#f1f1f1";
					document.getElementById(property).value = "#f1f1f1";
				}
			} else if (property === 'menubarForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#303030";
					document.getElementById(property).value = "#303030";
				}
			} else if (property === 'menubarHighlightBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#f1f1f1";
					document.getElementById(property).value = "#f1f1f1";
				}
			} else if (property === 'menubarHighlightForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#265a87";
					document.getElementById(property).value = "#265a87";
				}
			} else if (property === 'menuDropdownBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#ededed";
					document.getElementById(property).value = "#ededed";
				}
			} else if (property === 'menuDropdownForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#404040";
					document.getElementById(property).value = "#404040";
				}
			} else if (property === 'modalDialogBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#ffffff";
					document.getElementById(property).value = "#ffffff";
				}
			} else if (property === 'modalDialogForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#333333";
					document.getElementById(property).value = "#333333";
				}
			} else if (property === 'modalDialogHeaderFooterBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#ffffff";
					document.getElementById(property).value = "#ffffff";
				}
			} else if (property === 'modalDialogHeaderFooterForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#333333";
					document.getElementById(property).value = "#333333";
				}
			} else if (property === 'modalDialogHeaderFooterBorderColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#e5e5e5";
					document.getElementById(property).value = "#e5e5e5";
				}
			} else if (property === 'browseCategoryPanelColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#d7dce3";
					document.getElementById(property).value = "#d7dce3";
				}
			} else if (property === 'selectedBrowseCategoryBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#0087AB";
					document.getElementById(property).value = "#0087AB";
				}
			} else if (property === 'selectedBrowseCategoryForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#ffffff";
					document.getElementById(property).value = "#ffffff";
				}
			} else if (property === 'selectedBrowseCategoryBorderColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#0087AB";
					document.getElementById(property).value = "#0087AB";
				}
			} else if (property === 'deselectedBrowseCategoryBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#0087AB";
					document.getElementById(property).value = "#0087AB";
				}
			} else if (property === 'deselectedBrowseCategoryForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#ffffff";
					document.getElementById(property).value = "#ffffff";
				}
			} else if (property === 'deselectedBrowseCategoryBorderColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#0087AB";
					document.getElementById(property).value = "#0087AB";
				}
			} else if (property === 'badgeBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#666666";
					document.getElementById(property).value = "#666666";
				}
			} else if (property === 'badgeForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#ffffff";
					document.getElementById(property).value = "#ffffff";
				}
			} else if (property === 'closedPanelBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#e7e7e7";
					document.getElementById(property).value = "#e7e7e7";
				}
			} else if (property === 'closedPanelForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#333333";
					document.getElementById(property).value = "#333333";
				}
			} else if (property === 'openPanelBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#333333";
					document.getElementById(property).value = "#333333";
				}
			} else if (property === 'openPanelForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#ffffff";
					document.getElementById(property).value = "#ffffff";
				}
			} else if (property === 'panelBodyBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#ffffff";
					document.getElementById(property).value = "#ffffff";
				}
			} else if (property === 'panelBodyForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#404040";
					document.getElementById(property).value = "#404040";
				}
			} else if (property === 'defaultButtonBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#ffffff";
					document.getElementById(property).value = "#ffffff";
				}
			} else if (property === 'defaultButtonForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#333333";
					document.getElementById(property).value = "#333333";
				}
			} else if (property === 'defaultButtonBorderColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#cccccc";
					document.getElementById(property).value = "#cccccc";
				}
			} else if (property === 'defaultButtonHoverBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#eeeeee";
					document.getElementById(property).value = "#eeeeee";
				}
			} else if (property === 'defaultButtonHoverForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#333333";
					document.getElementById(property).value = "#333333";
				}
			} else if (property === 'defaultButtonHoverBorderColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#cccccc";
					document.getElementById(property).value = "#cccccc";
				}
			} else if (property === 'primaryButtonBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#1b6ec2";
					document.getElementById(property).value = "#1b6ec2";
				}
			} else if (property === 'primaryButtonForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#ffffff";
					document.getElementById(property).value = "#ffffff";
				}
			} else if (property === 'primaryButtonBorderColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#1b6ec2";
					document.getElementById(property).value = "#1b6ec2";
				}
			} else if (property === 'primaryButtonHoverBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#ffffff";
					document.getElementById(property).value = "#ffffff";
				}
			} else if (property === 'primaryButtonHoverForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#1b6ec2";
					document.getElementById(property).value = "#1b6ec2";
				}
			} else if (property === 'primaryButtonHoverBorderColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#1b6ec2";
					document.getElementById(property).value = "#1b6ec2";
				}
			} else if (property === 'actionButtonBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#1b6ec2";
					document.getElementById(property).value = "#1b6ec2";
				}
			} else if (property === 'actionButtonForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#ffffff";
					document.getElementById(property).value = "#ffffff";
				}
			} else if (property === 'actionButtonBorderColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#1b6ec2";
					document.getElementById(property).value = "#1b6ec2";
				}
			} else if (property === 'actionButtonHoverBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#ffffff";
					document.getElementById(property).value = "#ffffff";
				}
			} else if (property === 'actionButtonHoverForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#1b6ec2";
					document.getElementById(property).value = "#1b6ec2";
				}
			} else if (property === 'actionButtonHoverBorderColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#1b6ec2";
					document.getElementById(property).value = "#1b6ec2";
				}
			} else if (property === 'editionsButtonBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#f8f9fa";
					document.getElementById(property).value = "#f8f9fa";
				}
			} else if (property === 'editionsButtonForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#212529";
					document.getElementById(property).value = "#212529";
				}
			} else if (property === 'editionsButtonBorderColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#999999";
					document.getElementById(property).value = "#999999";
				}
			} else if (property === 'editionsButtonHoverBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#ffffff";
					document.getElementById(property).value = "#ffffff";
				}
			} else if (property === 'editionsButtonHoverForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#1b6ec2";
					document.getElementById(property).value = "#1b6ec2";
				}
			} else if (property === 'editionsButtonHoverBorderColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#1b6ec2";
					document.getElementById(property).value = "#1b6ec2";
				}
			} else if (property === 'toolsButtonBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#747474";
					document.getElementById(property).value = "#747474";
				}
			} else if (property === 'toolsButtonForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#ffffff";
					document.getElementById(property).value = "#ffffff";
				}
			} else if (property === 'toolsButtonBorderColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#636363";
					document.getElementById(property).value = "#636363";
				}
			} else if (property === 'toolsButtonHoverBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#636363";
					document.getElementById(property).value = "#636363";
				}
			} else if (property === 'toolsButtonHoverForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#ffffff";
					document.getElementById(property).value = "#ffffff";
				}
			} else if (property === 'toolsButtonHoverBorderColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#636363";
					document.getElementById(property).value = "#636363";
				}
			} else if (property === 'successButtonBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#5cb85c";
					document.getElementById(property).value = "#5cb85c";
				}
			} else if (property === 'successButtonForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#000000";
					document.getElementById(property).value = "#000000";
				}
			} else if (property === 'infoButtonBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#8cd2e7";
					document.getElementById(property).value = "#8cd2e7";
				}
			} else if (property === 'infoButtonForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#000000";
					document.getElementById(property).value = "#000000";
				}
			} else if (property === 'infoButtonBorderColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#999999";
					document.getElementById(property).value = "#999999";
				}
			} else if (property === 'infoButtonHoverBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#ffffff";
					document.getElementById(property).value = "#ffffff";
				}
			} else if (property === 'infoButtonHoverForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#217e9b";
					document.getElementById(property).value = "#217e9b";
				}
			} else if (property === 'infoButtonHoverBorderColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#217e9b";
					document.getElementById(property).value = "#217e9b";
				}
			} else if (property === 'warningButtonBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#f4d03f";
					document.getElementById(property).value = "#f4d03f";
				}
			} else if (property === 'warningButtonForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#000000";
					document.getElementById(property).value = "#000000";
				}
			} else if (property === 'warningButtonBorderColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#999999";
					document.getElementById(property).value = "#999999";
				}
			} else if (property === 'warningButtonHoverBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#ffffff";
					document.getElementById(property).value = "#ffffff";
				}
			} else if (property === 'warningButtonHoverForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#8d6708";
					document.getElementById(property).value = "#8d6708";
				}
			} else if (property === 'warningButtonHoverBorderColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#8d6708";
					document.getElementById(property).value = "#8d6708";
				}
			} else if (property === 'dangerButtonBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#D50000";
					document.getElementById(property).value = "#D50000";
				}
			} else if (property === 'dangerButtonForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#ffffff";
					document.getElementById(property).value = "#ffffff";
				}
			} else if (property === 'dangerButtonBorderColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#999999";
					document.getElementById(property).value = "#999999";
				}
			} else if (property === 'dangerButtonHoverBackgroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#ffffff";
					document.getElementById(property).value = "#ffffff";
				}
			} else if (property === 'dangerButtonHoverForegroundColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#D50000";
					document.getElementById(property).value = "#D50000";
				}
			} else if (property === 'dangerButtonHoverBorderColor') {
				if (extendedThemeDefault != null) {
					// if a value is present, grab the color from that theme instead of Aspen default
					document.getElementById(property + 'Hex').value = extendedThemeDefault;
					document.getElementById(property).value = extendedThemeDefault;
				} else {
					document.getElementById(property + 'Hex').value = "#D50000";
					document.getElementById(property).value = "#D50000";
				}
			}
		},
		checkContrast: function (property1, property2, oneWay, minRatio) {
			if (oneWay === undefined) {
				oneWay = false;
			}
			var color1 = $('#' + property1).val();
			var color2 = $('#' + property2).val();
			if (color1.length === 7 && color2.length === 7) {
				var luminance1 = AspenDiscovery.Admin.getLuminanceForColor(color1);
				var luminance2 = AspenDiscovery.Admin.getLuminanceForColor(color2);
				var contrastRatio;
				if (luminance1 > luminance2) {
					contrastRatio = ((luminance1 + 0.05) / (luminance2 + 0.05));
				} else {
					contrastRatio = ((luminance2 + 0.05) / (luminance1 + 0.05));
				}
				var contrastSpan1 = $("#contrast_" + property1);
				var contrastSpan2 = $("#contrast_" + property2);
				contrastSpan1.text(contrastRatio.toFixed(2));
				contrastSpan2.text(contrastRatio.toFixed(2));
				if (minRatio == 7.0) {
					if (contrastRatio < 4.5) {
						contrastSpan1.addClass("alert-danger");
						contrastSpan2.addClass("alert-danger");
						contrastSpan1.removeClass("alert-warning");
						contrastSpan2.removeClass("alert-warning");
						contrastSpan1.removeClass("alert-success");
						contrastSpan2.removeClass("alert-success");
					} else if (contrastRatio < minRatio) {
						contrastSpan1.removeClass("alert-danger");
						contrastSpan2.removeClass("alert-danger");
						contrastSpan1.addClass("alert-warning");
						contrastSpan2.addClass("alert-warning");
						contrastSpan1.removeClass("alert-success");
						contrastSpan2.removeClass("alert-success");
					} else {
						contrastSpan1.removeClass("alert-danger");
						contrastSpan2.removeClass("alert-danger");
						contrastSpan1.removeClass("alert-warning");
						contrastSpan2.removeClass("alert-warning");
						contrastSpan1.addClass("alert-success");
						contrastSpan2.addClass("alert-success");
					}
				} else {
					if (contrastRatio < 3.5) {
						contrastSpan1.addClass("alert-danger");
						contrastSpan2.addClass("alert-danger");
						contrastSpan1.removeClass("alert-warning");
						contrastSpan2.removeClass("alert-warning");
						contrastSpan1.removeClass("alert-success");
						contrastSpan2.removeClass("alert-success");
					} else if (contrastRatio < minRatio) {
						contrastSpan1.removeClass("alert-danger");
						contrastSpan2.removeClass("alert-danger");
						contrastSpan1.addClass("alert-warning");
						contrastSpan2.addClass("alert-warning");
						contrastSpan1.removeClass("alert-success");
						contrastSpan2.removeClass("alert-success");
					} else {
						contrastSpan1.removeClass("alert-danger");
						contrastSpan2.removeClass("alert-danger");
						contrastSpan1.removeClass("alert-warning");
						contrastSpan2.removeClass("alert-warning");
						contrastSpan1.addClass("alert-success");
						contrastSpan2.addClass("alert-success");
					}
				}
			} else {
				$("#contrastCheck_" + property1).hide();
				if (!oneWay) {
					$("#contrastCheck_" + property2).hide();
				}
				$("#contrast_" + property1).innerHTML = 'Unknown';
				if (!oneWay) {
					$("#contrast_" + property2).innerHTML = 'Unknown';
				}
			}

		},
		getLuminanceForColor: function (color) {
			var r = AspenDiscovery.Admin.getLuminanceComponent(color, 1, 2);
			var g = AspenDiscovery.Admin.getLuminanceComponent(color, 3, 2);
			var b = AspenDiscovery.Admin.getLuminanceComponent(color, 5, 2);
			return 0.2126 * r + 0.7152 * g + 0.0722 * b;
		},
		getLuminanceComponent: function (color, start, length) {
			var component = parseInt(color.substring(start, start + length), 16) / 255;
			if (component <= 0.03928) {
				return component / 12.92;
			} else {
				return Math.pow((component + 0.055) / 1.055, 2.4);
			}
		},
		updateLocationFields: function () {
			var useLibraryThemes = $("#useLibraryThemes").prop("checked");
			if (useLibraryThemes) {
				$("#propertyRowthemes").hide();
			} else {
				$("#propertyRowthemes").show();
			}
			var useLibraryAspenLiDAThemes = $("#useLibraryAspenLiDAThemes").prop("checked");
			if (useLibraryAspenLiDAThemes) {
				$("#propertyRowaspenLiDAThemes").hide();
			} else {
				$("#propertyRowaspenLiDAThemes").show();
			}
		},
		updateMaterialsRequestFields() {
			const materialRequestType = $("#enableMaterialsRequestSelect option:selected").val();
			const rowsToHide = [
				"#propertyRowdisplayMaterialsRequestToPublic",
				"#propertyRowallowDeletingILSRequests",
				"#propertyRowallowMaterialRequestsBranchChoice",
				"#propertyRowexternalMaterialsRequestUrl",
				"#propertyRowmaxRequestsPerYear",
				"#propertyRowmaxActiveRequests",
				"#propertyRowrequestCalendarStartDate",
				"#propertyRowmaterialsRequestDaysToPreserve",
				"#propertyRowmaterialsRequestFieldsToDisplay",
				"#propertyRowmaterialsRequestFormats",
				"#propertyRowmaterialsRequestFormFields",
				"#propertyRowmaterialsRequestSendStaffEmailOnNew",
				"#propertyRowmaterialsRequestNewEmail",
				"#propertyRowmaterialsRequestSendStaffEmailOnAssign",
				"#propertyRownewMaterialsRequestSummary",
				"#propertyRowyearlyRequestLimitType",
				"#propertyRowcheckRequestsForExistingTitles"
			];
			rowsToHide.forEach(selector => $(selector).hide());

			switch (materialRequestType) {
				case "1": // Aspen Request System
					[
						"#propertyRowdisplayMaterialsRequestToPublic",
						"#propertyRowmaxRequestsPerYear",
						"#propertyRowyearlyRequestLimitType",
						"#propertyRowmaxActiveRequests",
						"#propertyRowrequestCalendarStartDate",
						"#propertyRownewMaterialsRequestSummary",
						"#propertyRowmaterialsRequestDaysToPreserve",
						"#propertyRowmaterialsRequestFieldsToDisplay",
						"#propertyRowmaterialsRequestFormats",
						"#propertyRowmaterialsRequestFormFields",
						"#propertyRowmaterialsRequestSendStaffEmailOnNew",
						"#propertyRowmaterialsRequestNewEmail",
						"#propertyRowmaterialsRequestSendStaffEmailOnAssign",
						"#propertyRowcheckRequestsForExistingTitles"
					].forEach(selector => $(selector).show());
					break;
				case "2": // ILS Request System
					["#propertyRowallowDeletingILSRequests", "#propertyRowallowMaterialRequestsBranchChoice", "#propertyRowdisplayMaterialsRequestToPublic", "#propertyRownewMaterialsRequestSummary"]
						.forEach(selector => $(selector).show());
					break;
				case "3": // External Request Link
					["#propertyRowexternalMaterialsRequestUrl", "#propertyRowdisplayMaterialsRequestToPublic"]
						.forEach(selector => $(selector).show());
					break;
				default: // None (0)
					break;
			}

			return false;
		},

		updateHoldCancellationDateFields() {
			const showCancelDateEnabled = $("#showHoldCancelDate:checked").val();
			const fieldsToToggle = [
				"#propertyRowdefaultNotNeededAfterDays",
				"#propertyRowmaxHoldCancellationDate"
			];

			if (showCancelDateEnabled) {
				fieldsToToggle.forEach(selector => $(selector).show());
			} else {
				fieldsToToggle.forEach(selector => $(selector).hide());
			}

			return false;
		},

		updateDonationFields: function () {
			var donationsEnabled = $("#enableDonations");
			var donationsEnabledValue = $("#enableDonations:checked").val()
			if (donationsEnabledValue == 1) {
				$("#propertyRowallowDonationsToBranch").show();
				$("#propertyRowallowDonationEarmark").show();
				$("#propertyRowallowDonationDedication").show();
				$("#propertyRowdonationValues").show();
				$("#propertyRowdonationContent").show();
			} else {
				$("#propertyRowallowDonationsToBranch").hide();
				$("#propertyRowallowDonationEarmark").hide();
				$("#propertyRowallowDonationDedication").hide();
				$("#propertyRowdonationValues").hide();
				$("#propertyRowdonationContent").hide();
			}

			return false;
		},
		validateCompare() {
			const selectedObjects = $('.selectedObject:checked');
			if (selectedObjects.length === 2) {
				return true;
			} else {
				AspenDiscovery.showMessage(__('Failed to Compare Objects'), __('Please select only two objects to compare.'));
				return false;
			}
		},
		showBatchUpdateFieldForm: function (module, toolName, batchUpdateScope) {
			var selectedObjects = $('.selectedObject:checked');
			if (batchUpdateScope === 'all' || selectedObjects.length >= 1) {
				var url = Globals.path + "/Admin/AJAX";
				var params = {
					method: 'getBatchUpdateFieldForm',
					moduleName: module,
					toolName: toolName,
					batchUpdateScope: batchUpdateScope
				};
				$.getJSON(url, params,
					function (data) {
						if (data.success) {
							AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
						} else {
							$("#releaseNotes").html(__('Error') + " " + data.message);
						}
					}
				).fail(AspenDiscovery.ajaxFail);
				return false;
			} else {
				AspenDiscovery.showMessage(__('Error'), __('Please select at least one object to update'));
				return false;
			}
		},
		processBatchUpdateFieldForm: function (module, toolName, batchUpdateScope) {
			var selectedObjects = $('.selectedObject:checked');
			if (batchUpdateScope === 'all' || selectedObjects.length >= 1) {
				var url = Globals.path + "/Admin/AJAX";
				var selectedField = $('#fieldSelector').val();
				var selectedFieldControl = $('#' + selectedField);
				var newValue;
				if (selectedFieldControl.prop("type") === undefined) {
					selectedFieldControl = $('#' + selectedField + "Select");
				}
				if (selectedFieldControl.prop("type") === 'checkbox') {
					newValue = selectedFieldControl.prop("checked") ? 1 : 0;
				} else {
					newValue = selectedFieldControl.val();
				}
				var params = {
					method: 'doBatchUpdateField',
					moduleName: module,
					toolName: toolName,
					batchUpdateScope: batchUpdateScope,
					selectedField: selectedField,
					newValue: newValue
				};
				selectedObjects.each(function () {
					params[$(this).prop('name')] = 'on';
				});
				$.getJSON(url, params,
					function (data) {
						if (data.success) {
							AspenDiscovery.showMessage(data.title, data.message, true, true);
						} else {
							AspenDiscovery.showMessage(data.title, data.message);
						}
					}
				).fail(AspenDiscovery.ajaxFail);
				return false;
			} else {
				AspenDiscovery.showMessage(__('Error'), __('Please select at least one object to update'));
				return false;
			}
		},
		showCopyFacetGroupForm: function (id) {
			var url = Globals.path + "/Admin/AJAX";
			var params = {
				method: 'getCopyFacetGroupForm',
				facetGroupId: id
			};
			$.getJSON(url, params,
				function (data) {
					if (data.success) {
						AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
					} else {
						AspenDiscovery.showMessage(data.title, data.message);
					}
				}
			).fail(AspenDiscovery.ajaxFail);
			return false;
		},
		processCopyFacetGroupForm: function () {
			var url = Globals.path + "/Admin/AJAX";
			var applyToSettings = $('#displaySettingsSelector').val();
			var newGroupName = $('#groupName').val();
			var facetGroupId = $('#facetGroupId').val();
			var params = {
				method: 'doCopyFacetGroup',
				id: facetGroupId,
				name: newGroupName,
				displaySettings: applyToSettings
			};
			$.getJSON(url, params,
				function (data) {
					if (data.success) {
						AspenDiscovery.showMessage(data.title, data.message, true, true);
					} else {
						AspenDiscovery.showMessage(data.title, data.message);
					}
				}
			).fail(AspenDiscovery.ajaxFail);
			return false;
		},
		showCopyEventsFacetGroupForm: function (id) {
			var url = Globals.path + "/Admin/AJAX";
			var params = {
				method: 'getCopyEventsFacetGroupForm',
				facetGroupId: id
			};
			$.getJSON(url, params,
				function (data) {
					if (data.success) {
						AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
					} else {
						AspenDiscovery.showMessage(data.title, data.message);
					}
				}
			).fail(AspenDiscovery.ajaxFail);
			return false;
		},
		processCopyEventsFacetGroupForm: function () {
			var url = Globals.path + "/Admin/AJAX";
			var newGroupName = $('#groupName').val();
			var facetGroupId = $('#facetGroupId').val();
			var params = {
				method: 'doCopyEventsFacetGroup',
				id: facetGroupId,
				name: newGroupName
			};
			$.getJSON(url, params,
				function (data) {
					if (data.success) {
						AspenDiscovery.showMessage(data.title, data.message, true, true);
					} else {
						AspenDiscovery.showMessage(data.title, data.message);
					}
				}
			).fail(AspenDiscovery.ajaxFail);
			return false;
		},
		showBatchDeleteForm: function (module, toolName, batchDeleteScope) {
			var selectedObjects = $('.selectedObject:checked');
			if (batchDeleteScope === 'all' || selectedObjects.length >= 1) {
				var url = Globals.path + "/Admin/AJAX";
				var params = {
					method: 'getBatchDeleteForm',
					moduleName: module,
					toolName: toolName,
					batchDeleteScope: batchDeleteScope
				};
				$.getJSON(url, params,
					function (data) {
						if (data.success) {
							AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
						} else {
							$("#releaseNotes").html(__('Error') + " " + data.message);
						}
					}
				).fail(AspenDiscovery.ajaxFail);
				return false;
			} else {
				AspenDiscovery.showMessage(__('Error'), __('Please select at least one object to delete'));
				return false;
			}
		},
		processBatchDeleteForm: function (module, toolName, batchDeleteScope) {
			var selectedObjects = $('.selectedObject:checked');
			if (batchDeleteScope === 'all' || selectedObjects.length >= 1) {
				var url = Globals.path + "/Admin/AJAX";
				var params = {
					method: 'doBatchDelete',
					moduleName: module,
					toolName: toolName,
					batchDeleteScope: batchDeleteScope
				};
				selectedObjects.each(function () {
					params[$(this).prop('name')] = 'on';
				});
				$.getJSON(url, params,
					function (data) {
						if (data.success) {
							AspenDiscovery.showMessage(data.title, data.message, true, true);
						} else {
							AspenDiscovery.showMessage(data.title, data.message);
						}
					}
				).fail(AspenDiscovery.ajaxFail);
				return false;
			} else {
				AspenDiscovery.showMessage(__('Error'), __('Please select at least one object to delete'));
				return false;
			}
		},
		showCopyDisplaySettingsForm: function (id) {
			var url = Globals.path + "/Admin/AJAX";
			var params = {
				method: 'getCopyDisplaySettingsForm',
				settingsId: id
			};
			$.getJSON(url, params,
				function (data) {
					if (data.success) {
						AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
					} else {
						AspenDiscovery.showMessage(data.title, data.message);
					}
				}
			).fail(AspenDiscovery.ajaxFail);
			return false;
		},
		processCopyDisplaySettingsForm: function () {
			var url = Globals.path + "/Admin/AJAX";
			var newName = $('#settingsName').val();
			var settingsId = $('#settingsId').val();
			var params = {
				method: 'doCopyDisplaySettings',
				id: settingsId,
				name: newName
			};
			$.getJSON(url, params,
				function (data) {
					if (data.success) {
						AspenDiscovery.showMessage(data.title, data.message, true, true);
					} else {
						AspenDiscovery.showMessage(data.title, data.message);
					}
				}
			).fail(AspenDiscovery.ajaxFail);
			return false;
		},
		addFilterRow: function (module, toolName) {
			var url = Globals.path + "/Admin/AJAX";
			var params = {
				method: 'getFilterOptions',
				moduleName: module,
				toolName: toolName
			};
			$.getJSON(url, params,
				function (data) {
					if (data.success) {
						AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
					} else {
						AspenDiscovery.showMessage(data.title, data.message);
					}
				}
			).fail(AspenDiscovery.ajaxFail);
			return false;
		},
		getNewFilterRow: function (module, toolName) {
			var url = Globals.path + "/Admin/AJAX";
			var selectedFilter = $("#fieldSelector").val();
			var params = {
				method: 'getNewFilterRow',
				moduleName: module,
				toolName: toolName,
				selectedFilter: selectedFilter
			};
			$.getJSON(url, params,
				function (data) {
					if (data.success) {
						$('#activeFilters').append(data.filterRow);
						AspenDiscovery.closeLightbox();
					} else {
						AspenDiscovery.showMessage(data.title, data.message);
					}
				}
			).fail(AspenDiscovery.ajaxFail);
			return false;
		},
		displayReleaseNotes: function () {
			var url = Globals.path + "/Admin/ReleaseNotes";
			var selectedRelease = $('#releaseSelector').val();
			window.location.href = url + "?release=" + selectedRelease;
			return false;
		},
        displayApiDocs: function () {
            var url = Globals.path + "/API/Documentation";
            var selectedApi = $('#apiSelector').val();
            window.location.href = url + "?api=" + selectedApi;
            return false;
        },

		updateBrowseSearchForSource() {
			const selectedSource = $('#sourceSelect').val();

			const rowsToHide = [
				"#propertyRowsearchTerm",
				"#propertyRowdefaultFilter",
				"#propertyRowdefaultSort",
				"#propertyRowsourceListId",
				"#propertyRowsourceCourseReserveId"
			];
			rowsToHide.forEach(selector => $(selector).hide());

			switch (selectedSource) {
				case 'List':
					$("#propertyRowsourceListId").show();
					break;
				case 'CourseReserve':
					$("#propertyRowsourceCourseReserveId").show();
					break;
				default:
					[
						"#propertyRowsearchTerm",
						"#propertyRowdefaultFilter",
						"#propertyRowdefaultSort"
					].forEach(selector => $(selector).show());
					break;
			}

			this.updateSortOptionsForSource(selectedSource);
			return false;
		},

		updateSortOptionsForSource(selectedSource) {
			if (selectedSource === 'List' || selectedSource === 'CourseReserve') return;

			const sortOptionsBySource = {
				GroupedWork: {
					relevance: 'Best Match',
					popularity: 'Popularity',
					newest_to_oldest: 'Date Added',
					author: 'Author',
					title: 'Title',
					user_rating: 'Rating',
					holds: 'Number of Holds',
					publication_year_desc: 'Publication Year Desc',
					publication_year_asc: 'Publication Year Asc'
				},
				Events: {
					relevance: 'Best Match',
					event_date: 'Event Date',
					title: 'Title'
				},
				OpenArchives: {
					relevance: 'Best Match',
					title: 'Title'
				},
				Genealogy: {
					relevance: 'Best Match',
					title: 'Title'
				},
				EbscoEds: {
					relevance: 'Best Match'
				},
				Websites: {
					relevance: 'Best Match',
					title: 'Title'
				},
				CourseReserves: {
					relevance: 'Best Match',
					title: 'Title'
				},
				Lists: {
					relevance: 'Best Match',
					title: 'Title',
					newest_to_oldest: 'Date Added',
					oldest_to_newest: 'Date Added (Oldest First)',
					newest_updated_to_oldest: 'Date Updated',
					oldest_updated_to_newest: 'Date Updated (Oldest First)'
				}
			};

			const $sortSelect = $('#defaultSortSelect');
			const currentValue = $sortSelect.val();
			$sortSelect.empty();

			const sortOptions = sortOptionsBySource[selectedSource] || sortOptionsBySource.GroupedWork;
			Object.entries(/** @type {{ [key: string]: string }} */ sortOptions).forEach(([value, label]) => {
				$sortSelect.append(new Option(label, value));
			});


			if (sortOptions.hasOwnProperty(currentValue)) {
				$sortSelect.val(currentValue);
			} else {
				$sortSelect.prop('selectedIndex', 0);
			}
		},

		updateCollectionSpotlightFields() {
			const collSpotStyle = $("#styleSelect option:selected").val();
			const rowsToHide = [
				"#propertyRowshowTitle",
				"#propertyRowshowAuthor",
				"#propertyRowshowRatings",
				"#propertyRowautoRotate"
			];
			rowsToHide.forEach(selector => $(selector).hide());

			switch (collSpotStyle) {
				case "text-list":
					// All rows already hidden.
					break;
				case "horizontal-carousel":
					[
						"#propertyRowshowTitle",
						"#propertyRowshowAuthor",
						"#propertyRowshowRatings"
					].forEach(selector => $(selector).show());
					break;
				default:
					// Show all for other styles.
					rowsToHide.forEach(selector => $(selector).show());
					break;
			}

			if ($("#showViewMoreLink").is(":checked")) {
				$("#propertyRowviewMoreLinkMode").show();
			} else {
				$("#propertyRowviewMoreLinkMode").hide();
			}

			return false;
		},
		updateGroupedWorkDisplayFields() {
			const showSearchTools = $('#showSearchTools');
			if (showSearchTools.is(":checked")) {
				$("#propertyRowshowSearchToolsAtTop").show();
			} else {
				$("#propertyRowshowSearchToolsAtTop").hide();
			}

			const showSeriesSelection = $('#showInSearchResultsMainDetails_showSeries');
			const showSeriesSelected = showSeriesSelection.is(":checked");
			if (showSeriesSelected) {
				$("#propertyRowshowIndexedSeriesWithNoveList").show();
				$("#propertyRownumSeriesToShowBeforeMore").show();
				$("#propertyRowhideIndexedEContentSeries").show();
			} else {
				$("#propertyRowshowIndexedSeriesWithNoveList").hide();
				$("#propertyRownumSeriesToShowBeforeMore").hide();
				$("#propertyRowhideIndexedEContentSeries").hide();
			}

			if (!showSeriesSelection.data('listener-attached')) {
				showSeriesSelection.on('change', function() {
					AspenDiscovery.Admin.updateGroupedWorkDisplayFields();
				});
				showSeriesSelection.data('listener-attached', true);
			}
		},
		initializeFormatSort: function () {
			this.updateGroupedWorkSortFields('book');
			this.updateGroupedWorkSortFields('comic');
			this.updateGroupedWorkSortFields('movie');
			this.updateGroupedWorkSortFields('music');
			this.updateGroupedWorkSortFields('other');
		},
		updateGroupedWorkSortFields: function (groupingCategory) {
			if (groupingCategory == 'book') {
				var selectedOption = $("#bookSortMethodSelect").find(":selected").val();
				if (selectedOption == 1) {
					$("#propertyRowsortedBookFormats").hide();
				} else {
					$("#propertyRowsortedBookFormats").show();
				}
			} else if (groupingCategory == 'comic') {
				var selectedOption = $("#comicSortMethodSelect").find(":selected").val();
				if (selectedOption == 1) {
					$("#propertyRowsortedComicFormats").hide();
				} else {
					$("#propertyRowsortedComicFormats").show();
				}
			} else if (groupingCategory == 'movie') {
				var selectedOption = $("#movieSortMethodSelect").find(":selected").val();
				if (selectedOption == 1) {
					$("#propertyRowsortedMovieFormats").hide();
				} else {
					$("#propertyRowsortedMovieFormats").show();
				}
			} else if (groupingCategory == 'music') {
				var selectedOption = $("#musicSortMethodSelect").find(":selected").val();
				if (selectedOption == 1) {
					$("#propertyRowsortedMusicFormats").hide();
				} else {
					$("#propertyRowsortedMusicFormats").show();
				}
			} else if (groupingCategory == 'other') {
				var selectedOption = $("#otherSortMethodSelect").find(":selected").val();
				if (selectedOption == 1) {
					$("#propertyRowsortedOtherFormats").hide();
				} else {
					$("#propertyRowsortedOtherFormats").show();
				}
			}
		},
		updateGroupedWorkEContentSortFields: function () {
			var selectedOption = $("#sortMethodSelect").find(":selected").val();
			if (selectedOption === "1") {
				$("#propertyRowsortedEContentSources").hide();
			} else {
				$("#propertyRowsortedEContentSources").show();
			}
		},
		updateIndexingProfileFields: function () {
			var audienceType = $('#determineAudienceBySelect').val();
			if (audienceType === '3') {
				$("#propertyRowaudienceSubfield").show();
			} else {
				$("#propertyRowaudienceSubfield").hide();
			}
			var formatSource = $('#formatSourceSelect').val();
			if (formatSource === 'specified') {
				$("#propertyRowspecifiedFormat").show();
				$("#propertyRowspecifiedFormatCategory").show();
				$("#propertyRowspecifiedFormatBoost").show();
				$("#propertyRowcheckRecordForLargePrint").hide();
				$("#propertyRowformatMap").hide();
			} else if (formatSource === 'item') {
				$("#propertyRowspecifiedFormat").hide();
				$("#propertyRowspecifiedFormatCategory").hide();
				$("#propertyRowspecifiedFormatBoost").hide();
				$("#propertyRowformatMap").show();
				$("#propertyRowcheckRecordForLargePrint").show();
			} else {
				$("#propertyRowspecifiedFormat").hide();
				$("#propertyRowspecifiedFormatCategory").hide();
				$("#propertyRowspecifiedFormatBoost").hide();
				$("#propertyRowformatMap").show();
				$("#propertyRowcheckRecordForLargePrint").hide();
			}
		},
		setIndexingProfileDefaultsByIndexingClass: function () {
			var selectedIndexingClass = $("#indexingClassSelect").val();
			if (selectedIndexingClass === '') {
				$("#catalogDriver").val('AbstractIlsDriver');
			}else {
				if (selectedIndexingClass === 'ArlingtonKoha') {
					$("#catalogDriver").val('Koha');
				}else if (selectedIndexingClass === 'CarlX') {
					$("#catalogDriver").val('CarlX');
				}else if (selectedIndexingClass === 'Evergreen') {
					$("#catalogDriver").val('Evergreen');
				}else if (selectedIndexingClass === 'Evolve') {
					$("#catalogDriver").val('Evolve');
				}else if (selectedIndexingClass === 'III') {
					$("#catalogDriver").val('Sierra');
				}else if (selectedIndexingClass === 'Koha') {
					$("#catalogDriver").val('Koha');
				}else if (selectedIndexingClass === 'NashvilleCarlX') {
					$("#catalogDriver").val('Nashville');
				}else if (selectedIndexingClass === 'Polaris') {
					$("#catalogDriver").val('Polaris');
				}else if (selectedIndexingClass === 'Symphony') {
					$("#catalogDriver").val('SirsiDynixROA');
				}
			}
		},
		updateLayoutSettingsFields: function () {
			var useHomeLink = $('#useHomeLinkSelect').val();
			if ((useHomeLink === '0') || useHomeLink === '2') {
				$("#propertyRowshowBookIcon").show();
				$("#propertyRowhomeLinkText").hide();
			} else {
				$("#propertyRowshowBookIcon").hide();
				$("#propertyRowhomeLinkText").show();
			}
		},
		updateBrowseCategoryFields: function () {
			var sharingType = $('#sharingSelect').val();
			if (sharingType === 'library') {
				$("#propertyRowlibraryId").show();
			} else {
				$("#propertyRowlibraryId").hide();
			}
		},
		showCreateRoleForm: function () {
			AspenDiscovery.Account.ajaxLightbox(Globals.path + '/Admin/AJAX?method=getCreateRoleForm', true);
			return false;
		},
		createRole: function () {
			var url = Globals.path + '/Admin/AJAX';
			var params = {
				method: 'createRole',
				roleName: $('#roleName').val(),
				description: $('#description').val(),
				copyFrom: $('#roleCopySelector').val()
			}
			$.getJSON(url, params,
				function (data) {
					if (data.success) {
						window.location.href = Globals.path + '/Admin/Permissions?roleId=' + data.roleId;
					} else {
						AspenDiscovery.showMessage(__('Error'), data.message, false);
					}
				}
			).fail(AspenDiscovery.ajaxFail);
		},

		deleteRole: function (roleId) {
			var url = Globals.path + '/Admin/AJAX';
			var params = {
				method: 'deleteRole',
				roleId: $("#roleId").find("option:selected").val()
			}
			$.getJSON(url, params,
				function (data) {
					if (data.success) {
						window.location.href = Globals.path + '/Admin/Permissions';
					} else {
						AspenDiscovery.showMessage(__('Error'), data.message, false);
					}
				}
			).fail(AspenDiscovery.ajaxFail);
		},

		updateMakeRowAccordion: function () {
			var makeRowAccordion = $('#makeAccordion');
			$(makeRowAccordion).on('click', function () {
				if (makeRowAccordion.is(":checked")) {
					$("#rowTitle").attr('required', "true");
				} else {
					$("#rowTitle").removeAttr('required');
				}
			});
		},

		updateMakeCellAccordion: function () {
			var makeCellAccordion = $('#makeCellAccordion');
			$(makeCellAccordion).on('click', function () {
				if (makeCellAccordion.is(":checked")) {
					$("#title").attr('required', "true");
				} else {
					$("#title").removeAttr('required');
				}
			});
		},

		deleteNYTList: function (id) {
			var listId = id;
			if (confirm(__('Are you sure you want to delete this list?'))) {
				$.getJSON(Globals.path + '/Admin/AJAX?method=deleteNYTList&id=' + listId, function (data) {
					AspenDiscovery.showMessage(__('Success'), data.message, true, true);
				})
			}
			return false;
		},

		updateLibraryLinksFields: function () {
			var requireLogin = $('#showToLoggedInUsersOnly');
			if (requireLogin.is(":checked")) {
				$("#propertyRowallowAccess").show();
			} else {
				$("#propertyRowallowAccess").hide();
			}

			$(requireLogin).on('click', function () {
				if (requireLogin.is(":checked")) {
					$("#propertyRowallowAccess").show();
				} else {
					$("#propertyRowallowAccess").hide();
				}
			});
		},

		updateDonationsSettingFields: function () {
			var allowEarmarks = $('#allowDonationEarmark');
			if (allowEarmarks.is(":checked")) {
				$("#propertyRowdonationEarmarks").show();
			} else {
				$("#propertyRowdonationEarmarks").hide();
			}
			$(allowEarmarks).on('click', function () {
				if (allowEarmarks.is(":checked")) {
					$("#propertyRowdonationEarmarks").show();
				} else {
					$("#propertyRowdonationEarmarks").hide();
				}
			});

			var allowDedications = $('#allowDonationDedication');
			if (allowDedications.is(":checked")) {
				$("#propertyRowdonationDedicationTypes").show();
			} else {
				$("#propertyRowdonationDedicationTypes").hide();
			}

			$(allowDedications).on('click', function () {
				if (allowDedications.is(":checked")) {
					$("#propertyRowdonationDedicationTypes").show();
				} else {
					$("#propertyRowdonationDedicationTypes").hide();
				}
			});
		},
		createRecovery2FACode: function () {
			var username = $("#username").val();
			if (Globals.loggedIn) {
				$("#error").html("").hide();
				$("#generatedCode").html("").hide();

				$.getJSON(Globals.path + "/Admin/AJAX?method=createRecoveryCode&user=" + username, function (data) {
					// update #codeVerificationFailedPlaceholder with failed verification status, otherwise move onto next step
					if (data.success) {
						$("#error").html(data.message).hide();
						$("#generatedCode").html(data.message).show();
					} else {
						$("#generatedCode").html(data.message).hide();
						$("#error").html(data.message).show();
					}
					return data;
				});
			} else {
				AspenDiscovery.Account.ajaxLogin(null, function () {
					return AspenDiscovery.Account.verify2FA();
				}, false);
			}
			return false;
		},
		setDateFilterFieldVisibility: function (propertyName) {
			let selectedValue = $('#filterType_' + propertyName).val();
			if (selectedValue === 'afterTime') {
				$('#filterValue_' + propertyName).show();
				$('#filterValue2_' + propertyName).val('').hide();
			} else if (selectedValue === 'beforeTime') {
				$('#filterValue_' + propertyName).val('').hide();
				$('#filterValue2_' + propertyName).show();
			} else {
				$('#filterValue_' + propertyName).show();
				$('#filterValue2_' + propertyName).show();
			}
		},
		setIntegerFilterFieldVisibility: function (propertyName) {
			let selectedValue = $('#filterType_' + propertyName).val();
			if (selectedValue === 'equals' || selectedValue === 'greaterThan' || selectedValue === 'greaterThanOrEqual') {
				$('#filterValue_' + propertyName).show();
				$('#filterValue2_' + propertyName).val('').hide();
			} else if (selectedValue === 'lessThan' || selectedValue === 'lessThanOrEqual') {
				$('#filterValue_' + propertyName).val('').hide();
				$('#filterValue2_' + propertyName).show();
			} else {
				$('#filterValue_' + propertyName).show();
				$('#filterValue2_' + propertyName).show();
			}
		},
		getUrlOptions: function () {
			$('#propertyRowlinkUrl').hide();
			$('#propertyRowctaUrl').hide();
			$('#propertyRowdeepLinkId').hide();
			$('#propertyRowdeepLinkPath').hide();
			$('#propertyRowdeepLinkFullPath').hide();

			var linkType = $("#linkTypeSelect").val();
			if (linkType === "0" || linkType === 0 || linkType === "deepLink") {
				$('#propertyRowctaUrl').hide();
				$('#propertyRowlinkUrl').hide();
				$('#propertyRowdeepLinkId').hide();
				$('#propertyRowdeepLinkPath').show();
			} else {
				$('#propertyRowctaUrl').show();
				$('#propertyRowlinkUrl').show();
				$('#propertyRowdeepLinkId').hide();
				$('#propertyRowdeepLinkPath').hide();
				$('#propertyRowdeepLinkFullPath').hide();
			}
		},
		getDeepLinkFullPath: function () {
			var selectedPath = $("#deepLinkPathSelect").val();
			if (selectedPath === "search") {
				$('#propertyRowdeepLinkId').show();
				$('label[for="deepLinkId"]').text(__('Search Term'));
			} else if (selectedPath === "search/grouped_work") {
				$('#propertyRowdeepLinkId').show();
				$('label[for="deepLinkId"]').text(__('Grouped Work Id'));
			} else if (selectedPath === "search/browse_category") {
				$('#propertyRowdeepLinkId').show();
				$('label[for="deepLinkId"]').text(__('Browse Category Text Id'));
			} else if (selectedPath === "search/author") {
				$('#propertyRowdeepLinkId').show();
				$('label[for="deepLinkId"]').text(__('Author'));
			} else if (selectedPath === "search/list") {
				$('#propertyRowdeepLinkId').show();
				$('label[for="deepLinkId"]').text(__('List Id'));
			} else {
				$('#propertyRowdeepLinkId').hide();
			}
		},
		getSSOFields: function () {
			AspenDiscovery.Admin.toggleoAuthFields('hide');
			AspenDiscovery.Admin.toggleSamlFields('hide');
			AspenDiscovery.Admin.toggleLDAPFields('hide');
			AspenDiscovery.Admin.toggleOAuthGatewayFields();
			AspenDiscovery.Admin.toggleOAuthPrivateKeysField();
			AspenDiscovery.Admin.toggleSamlMetadataFields();
			$("#clientSecret").attr('autocomplete', "off");
			$("#ldapPassword").attr('autocomplete', "off");
			var ssoService = $("#serviceSelect").val();
			if (ssoService === "oauth") {
				AspenDiscovery.Admin.toggleoAuthFields('show');
				AspenDiscovery.Admin.toggleSamlFields('hide');
				AspenDiscovery.Admin.toggleLDAPFields('hide');
				AspenDiscovery.Admin.toggleOAuthGatewayFields();
				AspenDiscovery.Admin.toggleOAuthPrivateKeysField();
				AspenDiscovery.Admin.toggleSamlMetadataFields();
			} else if (ssoService === "saml") {
				AspenDiscovery.Admin.toggleSamlFields('show');
				AspenDiscovery.Admin.toggleoAuthFields('hide');
				AspenDiscovery.Admin.toggleLDAPFields('hide');
				AspenDiscovery.Admin.toggleOAuthGatewayFields();
				AspenDiscovery.Admin.toggleOAuthPrivateKeysField();
				AspenDiscovery.Admin.toggleSamlMetadataFields();
				AspenDiscovery.Admin.toggleSamlUserIdFields();
				AspenDiscovery.Admin.toggleSamlUsernameFormatFields();
			} else if (ssoService === 'ldap') {
				AspenDiscovery.Admin.toggleSamlFields('hide');
				AspenDiscovery.Admin.toggleoAuthFields('hide');
				AspenDiscovery.Admin.toggleLDAPFields('show');
				AspenDiscovery.Admin.toggleOAuthGatewayFields();
				AspenDiscovery.Admin.toggleOAuthPrivateKeysField();
				AspenDiscovery.Admin.toggleSamlMetadataFields();
				AspenDiscovery.Admin.toggleSamlUserIdFields();
				AspenDiscovery.Admin.toggleSamlUsernameFormatFields();
			} else {
				AspenDiscovery.Admin.toggleSamlFields('hide');
				AspenDiscovery.Admin.toggleoAuthFields('hide');
				AspenDiscovery.Admin.toggleLDAPFields('hide');
				AspenDiscovery.Admin.toggleOAuthGatewayFields();
				AspenDiscovery.Admin.toggleOAuthPrivateKeysField();
				AspenDiscovery.Admin.toggleSamlMetadataFields();
			}
		},
		toggleoAuthFields: function (displayMode) {
			if (displayMode === "show") {
				$('#propertyRowoAuthConfigSection').show();
				$('#propertyRowdataMappingSection').show();
			} else {
				$('#propertyRowoAuthConfigSection').hide();
				document.getElementById("clientSecret").value = "";
			}
		},
		toggleSamlFields: function (displayMode) {
			if (displayMode === "show") {
				$('#propertyRowsamlConfigSection').show();
				$('#propertyRowdataMappingSection').hide();
			} else {
				$('#propertyRowsamlConfigSection').hide();
			}
		},
		toggleLDAPFields: function (displayMode) {
			if (displayMode === "show") {
				$('#propertyRowldapConfigSection').show();
				$('#propertyRowdataMappingSection').show();
			} else {
				$('#propertyRowldapConfigSection').hide();
				document.getElementById("ldapPassword").value = "";
			}
		},
		toggleOAuthGatewayFields: function () {
			var oAuthGateway = $("#oAuthGatewaySelect").val();
			if (oAuthGateway === "custom") {
				$('#propertyRowoAuthCustomGatewayOptionsSection').show();
			} else {
				$('#propertyRowoAuthCustomGatewayOptionsSection').hide();
			}
		},
		toggleOAuthPrivateKeysField: function () {
			var oAuthGrantType = $("#oAuthGrantTypeSelect").val();
			if (oAuthGrantType === 2 || oAuthGrantType === '2') {
				$('#propertyRowoAuthPrivateKeys').show();
			} else {
				$('#propertyRowoAuthPrivateKeys').hide();
			}
		},
		toggleSamlMetadataFields: function () {
			var metadataType = $("#samlMetadataOptionSelect").val();
			if (metadataType === 'url') {
				$('#propertyRowssoXmlUrl').show();
				$('#propertyRowssoMetadataFilename').hide();
			} else {
				$('#propertyRowssoXmlUrl').hide();
				$('#propertyRowssoMetadataFilename').show();
			}
		},
		toggleSamlUserIdFields: function () {
			var userIdOption = $('#ssoUseGivenUserId');
			if (userIdOption.is(":checked")) {
				$('#propertyRowssoIdAttr').show();
			} else {
				$('#propertyRowssoIdAttr').hide();
			}
			$(userIdOption).on('click', function () {
				if (userIdOption.is(":checked")) {
					$('#propertyRowssoIdAttr').show();
				} else {
					$('#propertyRowssoIdAttr').hide();
				}
			});
		},
		toggleSamlUsernameFormatFields: function () {
			var usernameFormat = $('#ssoUseGivenUsername');
			if (usernameFormat.is(":checked")) {
				$('#propertyRowssoUsernameAttr').show();
				$('#propertyRowssoUsernameFormat').hide();
			} else {
				$('#propertyRowssoUsernameFormat').show();
				$('#propertyRowssoUsernameAttr').hide();
			}
			$(usernameFormat).on('click', function () {
				if (usernameFormat.is(":checked")) {
					$('#propertyRowssoUsernameAttr').show();
					$('#propertyRowssoUsernameFormat').hide();
				} else {
					$('#propertyRowssoUsernameFormat').show();
					$('#propertyRowssoUsernameAttr').hide();
				}
			});
		},
		toggleLibrarySharingOptions: function () {
			if ($('#owningLibrarySelect').val() !== '-1'){
				$('#propertyRowsharing').show();
				if ($('#sharingSelect').val() === '1'){
					$('#propertyRowsharedWithLibrary').show();
				} else {
					$('#propertyRowsharedWithLibrary').hide();
				}
			} else {
				$('#propertyRowsharing').hide();
				$('#propertyRowsharedWithLibrary').hide();
			}
		},
		toggleHeroSliderFields() {
			const imageType = $('#typeSelect').val();
			if (imageType === 'hero_slider') {
				$('#propertyRowaltText').show();
				$('#propertyRowpageLink').show();
				$('#propertyRowstartDate').show();
				$('#propertyRowendDate').show();
				$('#propertyRowaspectRatioWidth').show();
				$('#propertyRowaspectRatioHeight').show();
				$('#propertyRowcalculatedAspectRatio').show();
			} else {
				$('#propertyRowaltText').hide();
				$('#propertyRowpageLink').hide();
				$('#propertyRowstartDate').hide();
				$('#propertyRowendDate').hide();
				$('#propertyRowaspectRatioWidth').hide();
				$('#propertyRowaspectRatioHeight').hide();
				$('#propertyRowcalculatedAspectRatio').hide();
			}
		},
		updateHeroSliderFields() {
			const displayStyle = $('#displayStyleSelect').val();
			const $autoRotate = $('#autoRotate');

			if (displayStyle === 'digital_signage') {
				// noinspection JSUnresolvedReference
				$autoRotate.prop('checked', true).prop('disabled', true);
			} else {
				// noinspection JSUnresolvedReference
				$autoRotate.prop('disabled', false);
			}

			const preset = $('#aspectRatioPresetSelect').val();
			if (preset === 'custom') {
				$('#propertyRowaspectRatioWidth').show();
				$('#propertyRowaspectRatioHeight').show();
			} else {
				$('#propertyRowaspectRatioWidth').hide();
				$('#propertyRowaspectRatioHeight').hide();
				if (preset && preset.includes(':')) {
					const parts = preset.split(':');
					$('#aspectRatioWidth').val(parts[0]);
					$('#aspectRatioHeight').val(parts[1]);
				}
			}
		},
		linkingSettingOptionChange: function () {
			var url = Globals.path + "/Admin/AJAX";
			var pType = $("#pType").val();
			var selected = $('#accountLinkingSettingSelect option:selected').val();
			var params = {
				method: "getFormPTypeSetting",
				data: {pType: pType, selected: selected}
			};
			$.getJSON(url, params, function (data) {
				if (data.success === true) {
					AspenDiscovery.showMessageWithButtons(data.title, data.message, data.modalButtons);
				} else {
					return false;
				}
			});
		},

		toggleSSOSettingsInAccountProfile: function () {
			var authMethod = $("#authenticationMethodSelect").val();
			if (authMethod === "sso") {
				$('#propertyRowssoSettingId').show();
			} else {
				$('#propertyRowssoSettingId').hide();
			}
		},

		toggleAccountProfileIlsFields: function () {
			var selectedIls = $("#ilsSelect").val();
			var propertyRows = $(".propertyRow");
			propertyRows.each(function () {
				if ($(this).attr("data-related-ils") !== undefined){
					var relatedIls = $(this).data("related-ils");
					if (relatedIls.includes("~" + selectedIls + "~")) {
						$(this).show();
					}else{
						$(this).hide();
					}
				}
			});
		},

		toggleIlsSpecificFields: function () {
			var activeIls = $("#activeIls").val();
			var propertyRows = $(".propertyRow");
			propertyRows.each(function () {
				if ($(this).attr("data-related-ils") !== undefined){
					var relatedIls = $(this).data("related-ils");
					if (relatedIls.includes("~" + activeIls + "~")) {
						$(this).show();
					}else{
						$(this).hide();
					}
				}
			});
			var oneToManyCells = $(".oneToManyCell");
			oneToManyCells.each(function () {
				if ($(this).attr("data-related-ils") !== undefined){
					var relatedIls = $(this).data("related-ils");
					if (relatedIls.includes("~" + activeIls + "~")) {
						$(this).show();
					}else{
						$(this).hide();
					}
				}
			});
		},

		setAccountProfileDefaultsByIls: function () {
			var selectedIls = $("#ilsSelect").val();
			if (selectedIls === 'na') {
				$("#driver").val('');
				$("#authenticationMethodSelect").val('db') ;
			}else {
				$("#authenticationMethodSelect").val('ils') ;
				if (selectedIls === 'carlx') {
					$("#driver").val('CarlX');
				}else if (selectedIls === 'evergreen') {
					$("#driver").val('Evergreen');
				}else if (selectedIls === 'evolve') {
					$("#driver").val('Evolve');
				}else if (selectedIls === 'koha') {
					$("#driver").val('Koha');
				}else if (selectedIls === 'polaris') {
					$("#driver").val('Polaris');
				}else if (selectedIls === 'sierra') {
					$("#driver").val('Sierra');
				}else if (selectedIls === 'symphony') {
					$("#driver").val('SirsiDynixROA');
				}
			}
		},

		searchSettings: function () {
			var searchType = $("#settingsSearchType option:selected").val();
			var searchValue = $("#settingsSearch").val();
			var adminSections = $("#adminSections");
			var settingSearchSection = $("#settingSearchSection");
			if (searchType === "page") {
				adminSections.show();
				settingSearchSection.hide();
				var searchRegex = new RegExp(searchValue, 'i');
				if (searchValue.length === 0) {
					$(".adminAction").show();
					$(".adminSection").show();
				} else {
					var allAdminSections = $(".adminSection");
					allAdminSections.each(function () {
						var curSection = $(this);
						var sectionLabel = curSection.find(".adminSectionLabel");
						var adminSectionLabel = sectionLabel.text();
						var actionsInSection = curSection.find(".adminAction");
						if (searchRegex.test(adminSectionLabel)) {
							curSection.show();
							actionsInSection.show();
						} else {
							var numVisibleActions = 0;
							actionsInSection.each(function () {
								var curAction = $(this);
								var title = curAction.find(".adminActionLabel").text();
								var description = curAction.find(".adminActionDescription").text();
								var titleMatches = searchRegex.test(title);
								var descriptionMatches = searchRegex.test(description);
								if (!titleMatches && !descriptionMatches) {
									curAction.hide();
								} else {
									curAction.show();
									numVisibleActions++;
								}
							});
							if (numVisibleActions > 0) {
								curSection.show();
							} else {
								curSection.hide();
							}
						}
					});
				}
			}else{
				//Search for properties
				adminSections.hide();
				settingSearchSection.show();
				settingSearchSection.html("");
				if (this.settingSearchDebounceTimer != null) {
					clearTimeout(this.settingSearchDebounceTimer);
				}

				this.settingSearchDebounceTimer = setTimeout(() => {
					this.doSettingsSearch(searchValue);
				}, 500);
			}
		},
		settingSearchDebounceTimer: null,
		doSettingsSearch: function (searchValue) {
			var params = {
				method: 'searchAdminSettings',
				searchTerm: searchValue
			}
			var url = Globals.path + "/Admin/AJAX";
			$.getJSON(url, params, function (data) {
				$("#settingSearchSection").html(data.results);
			});
		},
		searchPermissions: function () {
			var searchValue = $("#searchPermissions").val();
			var searchRegex = new RegExp(searchValue, 'i');
			if (searchValue.length === 0) {
				$(".permissionRow").show();
				$(".permissionSection").show().removeClass('active');
				$('.searchCollapse').addClass('collapse').css('height', '0px');
			} else {
				$('.searchCollapse').removeClass('collapse').css('height', 'auto');
				$('.permissionSection').addClass('active');
				var allPermissionSections = $(".permissionSection");
				allPermissionSections.each(function () {
					var curSection = $(this);
					var sectionLabel = curSection.find(".permissionHeading");
					var permissionSectionLabel = sectionLabel.text();
					var permissionsInSection = curSection.find(".permissionRow");
					if (searchRegex.test(permissionSectionLabel)) {
						curSection.show();
						permissionsInSection.show();
					} else {
						var numVisibleActions = 0;
						permissionsInSection.each(function () {
							var curPermission = $(this);
							var title = curPermission.find("#permissionLabel").text();
							var description = curPermission.find("#permissionDescription").text();
							var titleMatches = searchRegex.test(title);
							var descriptionMatches = searchRegex.test(description);
							if (!titleMatches && !descriptionMatches) {
								curPermission.hide();
							} else {
								curPermission.show();
								numVisibleActions++;
							}
						});
						if (numVisibleActions > 0) {
							curSection.show();
						} else {
							curSection.hide();
						}
					}
				});
			}
		},

		getActiveIlsForPropertySearch: function () {
			var activeIlsInput = $("#activeIls");
			if (activeIlsInput.length > 0) {
				return activeIlsInput.val();
			}
			var ilsSelect = $("#ilsSelect");
			if (ilsSelect.length > 0) {
				return ilsSelect.val();
			}
			return null;
		},

		searchProperties: function () {
			var searchValue = $("#propertySearch").val();
			var searchRegex = new RegExp(searchValue, 'i');
			var propertyRows = $(".propertyRow");
			if (searchValue.length === 0) {
				propertyRows.show();
				$(".propertySectionHeading").show();
				$(".propertySection").show();
				if ($("#activeIls").length > 0) {
					AspenDiscovery.Admin.toggleIlsSpecificFields();
				} else if ($("#ilsSelect").length > 0) {
					AspenDiscovery.Admin.toggleAccountProfileIlsFields();
				}
				//Collapse all panels
				$(".editor .panel-title a").removeClass('expanded').addClass('collapsed').attr("aria-expanded", "false");
				$(".editor .panel").removeClass('active').attr("aria-expanded", "false");
				$(".editor .accordion_body").removeClass('in').hide();
			} else {
				var activeIls = AspenDiscovery.Admin.getActiveIlsForPropertySearch();
				propertyRows.hide();
				propertyRows.filter(function () {
					var row = $(this);
					var isSection = row.find(".propertyRow").length > 0;
					var relatedIls = row.closest("[data-related-ils]").data("related-ils");
					var appliesToIls = activeIls === null
						|| relatedIls === undefined
						|| String(relatedIls).indexOf("~" + activeIls + "~") !== -1;

					return !isSection && appliesToIls && searchRegex.test(row.text());
				}).each(function () {
					var row = $(this);
					// Show the matching field and parent section
					row.show();
					row.parents(".propertyRow").show();
				});
				//Expand only sections that contain a matching visible field
				$(".propertySection:visible .panel-title a").removeClass("collapsed").addClass("expanded").attr("aria-expanded", "true");
				$(".propertySection:visible .panel").addClass("active").attr("aria-expanded", "true");
				$(".propertySection:visible .accordion_body").addClass("in").show();
			}
		},

		searchAdminBar: function () {
			var searchValue = $("#searchAdminBar").val();
			var searchRegex = new RegExp(searchValue, 'i');
			if (searchValue.length === 0) {
				$(".adminMenuLink").show();
				$('.admin-search-collapse').addClass('collapse').css('height', '0px');
				$('.admin-menu-section').show().removeClass('active')
			} else {
				$('.admin-search-collapse').removeClass('collapse').css('height', 'auto');
				$('.admin-menu-section').addClass('active')
				var allMenuSections = $(".admin-menu-section");
				allMenuSections.each(function () {
					var curSection = $(this);
					var sectionLabel = curSection.find(".adminTitleItem");
					var menuSectionLabel = sectionLabel.text();
					var adminLinksInSection = curSection.find(".adminMenuLink");
					if (searchRegex.test(menuSectionLabel)) {
						curSection.show();
						adminLinksInSection.show();
					} else {
						var numVisibleActions = 0;
						adminLinksInSection.each(function () {
							var curMenuLink = $(this);
							var title = curMenuLink.find("a").text();
							var titleMatches = searchRegex.test(title);
							if (!titleMatches) {
								curMenuLink.hide();
							} else {
								curMenuLink.show();
								numVisibleActions++;
							}
						});
						if (numVisibleActions > 0) {
							curSection.show();
						} else {
							curSection.hide();
						}
					}
				});

			}
		},


		showSearch: function () {
			$('#adminSearchBox').css('display', 'block');
			$('#showSearchButton').css('display', 'none');
			document.getElementById('searchAdminBar').focus();
		},

		showFindCommunityContentForm: function (toolModule, toolName, objectType) {
			var params = {
				method: 'getSearchCommunityContentForm',
				toolModule: toolModule,
				toolName: toolName,
				objectType: objectType
			}
			var url = Globals.path + "/Admin/AJAX";
			$.getJSON(url, params, function (data) {
				AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
			}).fail(AspenDiscovery.ajaxFail);
			return false;
		},

		searchCommunityContentKeyDown: function (e, toolModule, toolName) {
			if (e.keyCode === 9) {
				AspenDiscovery.Admin.searchCommunityContent(toolModule, toolName);
			} else if (e.keyCode === 10 || e.keyCode === 13) {
				e.preventDefault();
				AspenDiscovery.Admin.searchCommunityContent(toolModule, toolName);
			}
			return false;
		},

		searchCommunityContent: function (toolModule, toolName) {
			$("#communitySearchResultsLoading").show();
			$("#communitySearchResults").html("");
			var searchForm = $("#searchCommunityContentForm");
			var objectType = searchForm.find("#objectType").val();
			var communitySearchTerm = searchForm.find("#communitySearchTerm").val();
			var url = Globals.path + '/API/CommunityAPI';
			var params = {
				'method': 'searchSharedContent',
				'objectType': objectType,
				'toolModule': toolModule,
				'toolName': toolName,
				'communitySearchTerm': communitySearchTerm,
				'includeHtml': true
			}
			$.getJSON(url, params, function (data) {
				$("#communitySearchResultsLoading").hide();
				if (data.success === true) {
					$("#communitySearchResults").html(data.communityResults);
				} else {
					$("#communitySearchResults").html(data.message);
				}
			});
		},

		searchReleaseNotes: function () {
			var url = Globals.path + '/Admin/AJAX';
			var searchTermString = $("#releaseSearchTerm").val();
			var params = {
				'method': 'searchReleaseNotes',
				'searchTerm': searchTermString,
				'includeHtml': true
			}

			if (searchTermString !== '') {
				$.getJSON(url, params, function (data) {
					$("#noSearchTerm").hide();
					$("#releaseNotesSearchResults").html(data.html);
				});
			} else {
				$("#noSearchTerm").show();
				$("#releaseNotesSearchResults").html('');
			}
		},

		showBatchScheduleUpdateForm: function (implementationStatus, siteType, version, timezone) {
			var url = Globals.path + '/Greenhouse/AJAX';
			var params = {
				'method': 'getBatchScheduleUpdateForm',
				'implementationStatus': implementationStatus,
				'siteType': siteType,
				'currentVersion': version,
				'timezone': timezone
			}
			AspenDiscovery.loadingMessage();
			$.getJSON(url, params,
				function (data) {
					AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
				}
			);
			return false;
		},

		showSelectedScheduleUpdateForm: function () {
			var selectedSites = AspenDiscovery.getSelectedAspenSites();
			if (selectedSites) {
				var url = Globals.path + '/Greenhouse/AJAX';
				var params = {
					'method': 'getSelectedScheduleUpdateForm',
					'sitesToUpdate': selectedSites
				}
				AspenDiscovery.loadingMessage();
				$.getJSON(url, params,
					function (data) {
						AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
					}
				);
				return false;
			}
		},

		showScheduleUpdateForm: function (siteId) {
			var url = Globals.path + '/Greenhouse/AJAX';
			var params = {
				'method': 'getScheduleUpdateForm',
				'siteId': siteId
			}
			AspenDiscovery.loadingMessage();
			$.getJSON(url, params,
				function (data) {
					AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
				}
			);
			return false;
		},

		scheduleUpdate: function () {
			var url = Globals.path + '/Greenhouse/AJAX?method=scheduleUpdate';
			var newData = new FormData($("#scheduleUpdateForm")[0]);
			$.ajax({
				url: url,
				type: 'POST',
				data: newData,
				dataType: 'json',
				success: function (data) {
					AspenDiscovery.showMessage(data.title, data.message, true, data.success);
				},
				async: false,
				contentType: false,
				processData: false
			});
			return false;
		},

		showScheduledUpdateDetails: function (id) {
			return AspenDiscovery.Account.ajaxLightbox(Globals.path + "/Greenhouse/AJAX?method=showScheduledUpdateDetails&id=" + id, true);
		},

		toggleFieldLock: function (module, tool, field) {
			var url = Globals.path + '/Admin/AJAX';
			var params = {
				method: 'toggleFieldLock',
				moduleName: module,
				toolName: tool,
				fieldName: field
			};

			$.getJSON(url, params, function (data) {
				if (data.success) {
					$('#fieldLock' + field).replaceWith(data.lockToggle);
				} else {
					AspenDiscovery.showMessage(__('An error occurred'), data.message);
				}
			});
			return false;
		},

		showCopyOptions: function (module, toolname, id) {
			var url = Globals.path + '/' + module + '/' + toolname;
			var params = {
				id: id,
				objectAction: 'getCopyOptions'
			};

			$.getJSON(url, params, function (data) {
				if (data.success) {
					AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
				} else {
					AspenDiscovery.showMessage(__('An error occurred'), data.message);
				}
			});
			return false;
		},

		showCopyMenuLinksForm: function (libraryId) {
			var url = Globals.path + '/Admin/AJAX';
			var params = {
				method: 'getCopyMenuLinksForm',
				libraryId: libraryId
			};

			$.getJSON(url, params, function (data) {
				if (data.success) {
					AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
				} else {
					AspenDiscovery.showMessage(__('An error occurred'), data.message);
				}
			});
			return false;
		},

		processCopyMenuLinksForm: function () {
			var selectedMenuLinks = $('.menuLink:checked');
			var selectedLibraries = $('.library:checked');
			if (selectedMenuLinks.length >= 1) {
				if (selectedLibraries.length >= 1) {
					var url = Globals.path + "/Admin/AJAX";
					var params = {
						method: 'copyMenuLinks',
						sourceLibraryId: $('#sourceLibraryId').val()
					};
					selectedMenuLinks.each(function () {
						params[$(this).prop('name')] = 'on';
					});
					selectedLibraries.each(function () {
						params[$(this).prop('name')] = 'on';
					});
					$.getJSON(url, params,
						function (data) {
							if (data.success) {
								AspenDiscovery.showMessage(data.title, data.message, true, true);
							} else {
								AspenDiscovery.showMessage(data.title, data.message);
							}
						}
					).fail(AspenDiscovery.ajaxFail);
					return false;
				} else {
					alert(__('Select at least one library to copy to'));
				}
			} else {
				alert(__('Select at least one menu link to copy'));
			}
			return false;
		},

		calculateGroupingCategories: function (sourceControl) {
			var sourceControlObj = $(sourceControl);
			var index = sourceControlObj.data("id");
			if (index !== undefined) {
				var format = $('input[name="formatMap_format[' + index + ']"]').val();
				var formatCategory = $('select[name="formatMap_formatCategory[' + index + ']"] option:selected').val();
				var groupingCategory = 'book';
				if (format.match(/graphicnovel|graphic novel|comic|ecomic|manga/gi)) {
					groupingCategory = 'comic';
				} else {
					if (formatCategory === "Movies") {
						groupingCategory = 'movie';
					} else if (formatCategory === "Music") {
						groupingCategory = 'music';
					} else if (formatCategory === "Other") {
						groupingCategory = 'other';
					}
				}
				$("#formatMap_groupingCategory_" + index).text(groupingCategory);
			}
			return true;
		},
		updateSyndeticsFields: function () {
			var isUnbound = $("#syndeticsUnbound").prop("checked");
			if (isUnbound) {
				$("#propertyRowunboundAccountNumber").show();
				$("#propertyRowunboundInstanceNumber").show();
				$("#propertyRowhasSummary").hide();
				$("#propertyRowhasAvSummary").hide();
				$("#propertyRowhasAvProfile").hide();
				$("#propertyRowhasToc").hide();
				$("#propertyRowhasExcerpt").hide();
				$("#propertyRowhasFictionProfile").hide();
				$("#propertyRowhasAuthorNotes").hide();
				$("#propertyRowhasVideoClip").hide();
			} else {
				$("#propertyRowunboundAccountNumber").hide();
				$("#propertyRowunboundInstanceNumber").hide();
				$("#propertyRowhasSummary").show();
				$("#propertyRowhasAvSummary").show();
				$("#propertyRowhasAvProfile").show();
				$("#propertyRowhasToc").show();
				$("#propertyRowhasExcerpt").show();
				$("#propertyRowhasFictionProfile").show();
				$("#propertyRowhasAuthorNotes").show();
				$("#propertyRowhasVideoClip").show();
			}
		},
		validateSublocationHoldPickupAreaAspen: function (sourceControl) {
			var sourceControlObj = $(sourceControl);
			var index = sourceControlObj.data("id");
			if (index !== undefined) {
				var ilsId = $('input[name="sublocations_ilsId[' + index + ']"]').val();
				var isValidHoldPickupAreaILSValue = $('input[name="sublocations_isValidHoldPickupAreaILS[' + index + ']"]').is(":checked");
				var isValidHoldPickupAreaAspen = $('input[name="sublocations_isValidHoldPickupAreaAspen[' + index + ']"]');
				if (ilsId === '' || !isValidHoldPickupAreaILSValue) {
					isValidHoldPickupAreaAspen.removeAttr('checked');
					$(isValidHoldPickupAreaAspen).attr('disabled', true);
				} else {
					$(isValidHoldPickupAreaAspen).attr('disabled', false);
				}
			}
			return true;
		},

		checkSSOAuthOnlyPatronTypes: function (changedTarget) {
			const $ssoCheckbox = $("#ssoAuthOnly");
			const isSSOEnabled = $ssoCheckbox.is(':checked');
			const ssoSettingId = $("input[name='id']").val();
			const $formGroup = $ssoCheckbox.closest(".form-group");
			const $fallbackSelect = $("select[name='ssoCategoryIdFallback']");
			const $serviceSelect = $("#serviceSelect");
			const samlStaffPTypeSelect = $("select[name='samlStaffPType']");
			const oAuthStaffPTypeSelect = $("select[name='oAuthStaffPType']")
			const ssoService = $serviceSelect.val();
			const warningId = "#ssoAuthOnly_warning";
			const fallbackWarningId = "#fallback_warning";
			const staffWarningId = "#staff_warning";

			// Get the appropriate staff type selector based on the current service.
			let $staffTypeSelect;
			if (ssoService === 'saml') {
				$staffTypeSelect = samlStaffPTypeSelect
			} else if (ssoService === 'oauth') {
				$staffTypeSelect = oAuthStaffPTypeSelect
			} else {
				$staffTypeSelect = $();
			}

			// Check if LDAP is selected as the service or no service selected, and if so, exit early.
			if (ssoService === 'ldap' || ssoService === '0') {
				$(warningId).remove();
				$(fallbackWarningId).remove();
				$(staffWarningId).remove();
				return true;
			}

			// Remove previous warnings and listeners.
			if (changedTarget === 'fallback') {
				$(fallbackWarningId).remove();
			}
			else if (changedTarget === 'staff') {
				$(staffWarningId).remove();
			}
			else {
				$(fallbackWarningId).remove();
				$(staffWarningId).remove();
				$(warningId).remove();
			}
			$fallbackSelect.off('change.ssoWarning');
			samlStaffPTypeSelect.off('change.ssoWarning');
			oAuthStaffPTypeSelect.off('change.ssoWarning');
			$serviceSelect.off('change.ssoService');

			// Change listener to service selector to rerun validation.
			$serviceSelect.on('change.ssoService', function() {
				setTimeout(() => AspenDiscovery.Admin.checkSSOAuthOnlyPatronTypes(), 100);
			});

			if (!isSSOEnabled) return true;

			// Show loading message.
			if (!changedTarget) {
				$formGroup.after(`
					<div id="ssoAuthOnly_warning" class="alert alert-warning mt-2">
						<strong>Checking patron type configuration...</strong>
					</div>
				`);
			}

			$fallbackSelect.on('change.ssoWarning', function () {
				setTimeout(() => AspenDiscovery.Admin.checkSSOAuthOnlyPatronTypes('fallback'), 100);
			});

			$staffTypeSelect.on('change.ssoWarning', function () {
				setTimeout(() => AspenDiscovery.Admin.checkSSOAuthOnlyPatronTypes('staff'), 100);
			});

			$.getJSON(`${Globals.path}/Admin/AJAX`, {
				method: 'getSSOPatronTypesForProfiles',
				ssoSettingId: ssoSettingId
			}).done(function (response) {
				if (changedTarget === 'fallback') {
					$(fallbackWarningId).remove();
				}
				else if (changedTarget === 'staff') {
					$(staffWarningId).remove();
				}
				else {
					$(fallbackWarningId).remove();
					$(staffWarningId).remove();
					$(warningId).remove();
				}

				if (!response.success) {
					showError(response.message || 'Could not retrieve patron type information.');
					return;
				}

				const {
					adminSSOExists,
					primaryProfilesData,
					adminSSOPatronTypes
				} = response;

				if (!adminSSOExists) {
					showMissingProfileError();
					return;
				}

				const adminPatronTypeKeys = Object.keys(adminSSOPatronTypes || {});
				const missingLabels = new Set();

				const selectedStaffType = $staffTypeSelect.val();
				const selectedFallbackType = $fallbackSelect.val();

				for (const [profileId, patronTypes] of Object.entries(primaryProfilesData)) {
					for (const [ptypeValue, ptypeLabel] of Object.entries(/** @type {Record<string, string>} */ (patronTypes))) {
						if (!adminPatronTypeKeys.includes(ptypeValue)) {
							missingLabels.add(ptypeLabel);

							if ((!changedTarget || changedTarget === 'staff') && ptypeValue === selectedStaffType && $staffTypeSelect.length > 0) {
								$(staffWarningId).remove();
								$staffTypeSelect.closest(".form-group").after(`
									<div id="staff_warning" class="alert alert-danger mt-2">
										<strong>Warning:</strong> The selected staff patron type "${ptypeLabel}" does not exist in the admin_sso profile.
										This patron type must be assigned to the admin_sso profile with the "Treat as Staff" option enabled and its respective staff role assigned for proper staff permissions.
										${ssoService === 'saml'
									? `<div class="mt-2">You may leave this blank if you selected a "A fallback value for category ID" assigned to the admin_sso account profile.</div>`
									: ''
								}
									</div>
								`);
							}

							if ((!changedTarget || changedTarget === 'fallback') && ptypeValue === selectedFallbackType) {
								$(fallbackWarningId).remove();
								$fallbackSelect.closest(".form-group").after(`
									<div id="fallback_warning" class="alert alert-danger mt-2">
										<strong>Warning:</strong> The selected fallback patron type "${ptypeLabel}" is not assigned to the admin_sso profile.
										This patron type must be assigned to the admin_sso profile for SSO users to receive the correct permissions.
									</div>
								`);
							}
						}
					}
				}

				if (!changedTarget) {
					$(warningId).remove();
					const availablePatronTypes = Object.values(adminSSOPatronTypes || {});
					let warningHtml = `
						<div id="ssoAuthOnly_warning" class="alert alert-warning mt-2">
							<strong>Important:</strong> When "Only authenticate users with single sign-on" is enabled, 
							you must ensure that patron types used by SSO users are assigned to the admin_sso account profile.`;

					if (missingLabels.size > 0) {
						warningHtml += `
							<div class="mt-2">
								The following patron types from other primary account profile(s) are not assigned to the admin_sso profile: 
								${[...missingLabels].join(", ")}.
							</div>`;
					}

					if (availablePatronTypes.length > 0) {
						warningHtml += `
							<div class="mt-2">
								<strong>Available patron type(s) assigned to the admin_sso profile:</strong> ${availablePatronTypes.join(", ")}.
							</div>`;
					} else {
						warningHtml += `
							<div class="mt-2">
								<strong>No patron types are assigned to the admin_sso profile.</strong>
							</div>`;
					}

					warningHtml += `
						<div class="mt-2">
							<strong>Solution:</strong> Create at least one matching patron type assigned to the admin_sso profile that should have the same permissions 
							as its counterpart in other account profile(s).
						</div>
					</div>`;

					$formGroup.after(warningHtml);
				}
			}).fail(function () {
				showError('Could not connect to the server to verify patron types.');
			});

			return true;

			function showError(message) {
				$(warningId).remove();
				$formGroup.after(`
					<div id="ssoAuthOnly_warning" class="alert alert-warning mt-2">
						<p><strong>${message}</strong></p>
						<strong>Important:</strong> When "Only authenticate users with single sign-on" is enabled, 
						you must ensure that patron types used by SSO users are assigned to the admin_sso account profile. 
						If using a fallback patron type, it must also exist in the admin_sso profile.
						<div class="mt-2">Failure to configure these properly will result in users not receiving the correct permissions and staff features may not work.</div>
					</div>
				`);
			}

			function showMissingProfileError() {
				$(warningId).remove();
				$formGroup.after(`
					<div id="ssoAuthOnly_warning" class="alert alert-danger alert-outline mt-2">
						<strong>Error:</strong> The "admin_sso" account profile has not been created yet. 
						This profile is required when "Only authenticate users with single sign-on" is enabled.
						Please complete initial SSO setup first and ensure it is spelled and formatted correctly.
					</div>
				`);
			}
		},

		recycleBinDelete(scope) {
			const selected = $('.selectedObject:checked');
			const count = selected.length;
			let title, body, okLabel;

			if (scope === 'selected') {
				if (!selected.length) {
					AspenDiscovery.showMessage(__('Failed to Delete Selected Objects'), __('Please select at least one object to delete.'));
					return false;
				}
			}
			if (scope === 'all') {
				title = __('Permanently Delete All');
				body = __('Are you sure you want to permanently delete ALL objects? This action cannot be undone.');
				okLabel = __('Delete All');
			} else {
				title = __('Permanently Delete Selected');
				body = __('Are you sure you want to permanently delete {count} object(s)? This action cannot be undone.', { count: count });
				okLabel = __('Delete');
			}

			const confirmJs = "$(\"#objectAction\").val(\"batchHardDelete\"); $(\"#propertiesListForm\").trigger('submit');";

			AspenDiscovery.confirm(title, body, okLabel, __('Cancel'), false, confirmJs, 'btn-danger');
			return false;
		},

		getNotificationDevicesForUser: function (tokenType="expo") {
			const barcode = $("#testPatronBarcode").val();
			if (barcode) {
				$.getJSON(Globals.path + "/Admin/AJAX?method=getNotificationDevicesForUser&user=" + barcode + "&tokenType=" + tokenType, function (data) {
					if (data.success) {
						$("#error").html(data.message).hide();
						$("#patronDevices").html(data.message).show();
						$("#notificationSetup").show();
					} else {
						$("#patronDevices").html(data.message).hide();
						$("#error").html(data.message).show();
					}
					return data;
				});
			}
			return false;
		},
		displayDigitalRewardPlaceholderUpload: function () {
			const placeholderImageUpload = $('#propertyRowdigitalRewardPlaceholderImage');
			const digitalRewardControl = $('#displayDigitalRewardOnlyWhenAwarded');
			const displayOnRewardOnlyIsChecked = digitalRewardControl.is(':checked');

			if (displayOnRewardOnlyIsChecked) {
				placeholderImageUpload.show();
			} else {
				placeholderImageUpload.hide();
			}
		},
		highlightCampaignsOpenToEnroll: function() {
			const highlightOpenToEnrollCampaigns = $('#propertyRowhighlightCommunityEngagementOpenToEnroll');
			const highlightCampaigns = $('#highlightCommunityEngagement');
			const isChecked = highlightCampaigns.is(':checked');

				if (isChecked) {
					highlightOpenToEnrollCampaigns.show();
				} else {
					highlightOpenToEnrollCampaigns.hide();
				}
		},

		initializeScrollPositioning() {
			// Check if the scrollToId parameter is in the URL.
			const urlParams = new URLSearchParams(window.location.search);
			const scrollToId = urlParams.get('scrollToId');
			if (!scrollToId) return;

			const findTargetRow = () => {
				return $('#adminTable tbody tr').filter((index, row) => {
					const $row = $(row);
					const $editLink = $row.find(`a[href*="objectAction=edit"][href*="id=${scrollToId}"]`);
					return $editLink.length > 0;
				}).first();
			};

			const scrollPageToTable = () => {
				const $tableContainer = $('.adminTableRegion');
				if ($tableContainer.length === 0) return;

				const containerOffset = $tableContainer.offset();
				const windowHeight = $(window).height();
				const windowScrollTop = $(window).scrollTop();
				const containerTop = containerOffset.top;
				const containerBottom = containerTop + $tableContainer.outerHeight();

				// Check if the container needs to be scrolled into view.
				const containerNotVisible = containerTop < windowScrollTop || containerBottom > (windowScrollTop + windowHeight);
				if (containerNotVisible) {
					window.scrollTo(0, containerTop - 100);
				}
			};

			const scrollTableToRow = ($targetRow) => {
				const $tableContainer = $('.adminTableRegion');
				const $table = $('#adminTable');

				if ($tableContainer.length === 0 || $table.length === 0 || $targetRow.length === 0) {
					return false;
				}

				// Calculate position relative to the table container only.
				const containerOffset = $tableContainer.offset();
				const rowOffset = $targetRow.offset();
				const relativeRowTop = rowOffset.top - containerOffset.top;
				const containerHeight = $tableContainer.height();
				const targetScroll = relativeRowTop - (containerHeight / 2);
				$tableContainer.scrollTop(Math.max(0, targetScroll));

				return true;
			};

			const $targetRow = findTargetRow();
			if ($targetRow.length === 0) {
				return;
			}

			// Always scroll page immediately.
			scrollPageToTable();

			// Check if there are images in the table that might still be loading.
			const $images = $('#adminTable img');
			if ($images.length > 0) {
				const $indicator = $('<div class="scroll-loading-indicator" style="position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); background: rgba(0,0,0,0.8); color: white; padding: 10px 20px; border-radius: 5px; z-index: 9999; font-size: 14px;"><i class="fas fa-spinner fa-spin"></i> Positioning content...</div>');
				$('body').append($indicator);

				let loadedCount = 0;
				const totalImages = $images.length;
				let isCompleted = false;

				const finalizeScrolling = () => {
					if (isCompleted) return;
					isCompleted = true;

					// Calculate position relative to container only.
					const $tableContainer = $('.adminTableRegion');
					const containerOffset = $tableContainer.offset();
					const rowOffset = $targetRow.offset();
					const relativeRowTop = rowOffset.top - containerOffset.top;
					const containerHeight = $tableContainer.height();
					const targetScroll = relativeRowTop - (containerHeight / 2);
					$tableContainer.scrollTop(Math.max(0, targetScroll));

					$indicator.remove();
				};

				const checkAllImagesLoaded = () => {
					loadedCount++;
					if (loadedCount >= totalImages) {
						setTimeout(finalizeScrolling, 100);
					}
				};

				// Set a timeout fallback in case images don't load properly.
				const timeoutId = setTimeout(() => {
					console.warn('Image loading timeout - proceeding with scroll positioning.');
					finalizeScrolling();
				}, 5000);

				$images.each(function() {
					const img = this;
					if (img.complete && img.naturalWidth > 0) {
						checkAllImagesLoaded();
					} else {
						$(img).on('load error', () => {
							checkAllImagesLoaded();
							if (loadedCount >= totalImages) {
								clearTimeout(timeoutId);
							}
						});
					}
				});

				if (loadedCount >= totalImages) {
					clearTimeout(timeoutId);
				}
			} else {
				// No images, scroll to row immediately.
				scrollTableToRow($targetRow);
			}
		},

		toggleCheckboxOptions(checkboxId) {
			const $optionsDiv = $('#' + checkboxId + '_options');
			if ($('#' + checkboxId).prop('checked')) {
				$optionsDiv.stop(true, true).slideDown(200);
			} else {
				$optionsDiv.stop(true, true).slideUp(200);
			}
		},

		toggleAllCheckboxOptions(propName, selectAllId){
			const $selectAll = $(selectAllId);
			const isChecked = $selectAll.prop('checked');
			const $checkboxes = $(`.${propName}Checkbox`);

			$checkboxes.each((_, el) => {
				const $checkbox = $(el);
				const id = $checkbox.attr('id');
				const $options = $(`#${id}_options`);

				$checkbox.prop('checked', isChecked);
				if (isChecked) {
					$options.stop(true, true).slideDown(200);
				} else {
					$options.stop(true, true).slideUp(200);
				}
			});
		},

		toggleHomeScreenIconTypeFields: function () {
			$('#propertyRowmaterialIcon').hide();
			$('#propertyRowuploadIcon').hide();

			var linkType = $("#typeOfIconSelect").val();
			if (linkType === "uploadIcon") {
				$('#propertyRowmaterialIcon').hide();
				$('#propertyRowuploadIcon').show();
			} else {
				$('#propertyRowmaterialIcon').show();
				$('#propertyRowuploadIcon').hide();
			}
		},

		getBatchUpdateHolidayForm: function (scope){
			var url = Globals.path + "/Admin/AJAX?method=getBatchUpdateHolidayForm&scopeLevel=" + scope;
			AspenDiscovery.Account.ajaxLightbox(url, true);
		},

		batchUpdateHolidays: function(holidayInfo, scope) {
			//var holidayInfo = $('#holidayInformation').val();
			var url = Globals.path + "/Admin/AJAX?method=batchUpdateHolidays&scope=" + scope;
			var params = new FormData();
			params.append('holidayInfo', holidayInfo);
			var holidayYear = $('#holidayYear').val();
			if (holidayYear) {
				params.append('holidayYear', holidayYear);
			}

			$.ajax({
				url: url,
				type: 'POST',
				data: params,
				dataType: 'json',
				success: function (data) {
					AspenDiscovery.showMessage(data.title, data.message, true, data.success);
				},
				async: false,
				contentType: false,
				processData: false
			});
			return false;
		},
		showPaymentDetails: function (paymentId) {
			var url = Globals.path + "/Admin/AJAX";
			var params = {
				method: 'getPaymentDetails',
				paymentId: paymentId
			};

			// noinspection JSUnresolvedFunction
			$.getJSON(url, params, function (data) {
				AspenDiscovery.showMessage(data.title, data.modalBody);
			}).fail(AspenDiscovery.ajaxFail);
			return false;
		},
		toggle2FATOTPOptions: function () {
			var allowTOTP = $("#allowTotp").prop("checked");
			if (allowTOTP) {
				$('#propertyRowissuerTOTP').show();
			} else {
				$('#propertyRowissuerTOTP').hide();
			}
		},
		toggle2FAAssignOptions: function () {
			$('#propertyRowlibraries').hide();
			$('#propertyRowptypes').hide();
			$('#propertyRowroles').hide();

			var assignBy = $("#assignToUsersBySelect").val();
			if (assignBy === "accountProfile") {
				$('#propertyRowlibraries').hide();
				$('#propertyRowptypes').hide();
				$('#propertyRowroles').hide();
			} else if (assignBy === "role") {
				$('#propertyRowlibraries').hide();
				$('#propertyRowptypes').hide();
				$('#propertyRowroles').show();
			} else {
				$('#propertyRowlibraries').show();
				$('#propertyRowptypes').show();
				$('#propertyRowroles').hide();
			}
		},
		configureRateLimits: function () {
			var url = Globals.path + "/OAuth2/RateLimitingAJAX";
			var params = {
				method: 'configureRateLimits'
			};

			$.getJSON(url, params)
				.done(function (data) {
					if (data.success) {
						AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
					} else {
						AspenDiscovery.showMessage(__('Error'), data.message);
					}
				})
				.fail(function () {
					AspenDiscovery.showMessage(__('Error'), __('An error occurred while retrieving rate limit configuration.'));
				});

			return false;
		},
		updateOAuth2GrantType: function () {
			var clientType = $("#client_typeSelect").val();
			// Show/hide redirect_uri fields based on client_type
			if (clientType === "web_application") {
				$("#propertyRowredirect_uri").show();
			} else {
				$("#propertyRowredirect_uri").hide();
			}
		},
		updateOAuth2Scopes: function (element) {
			const dependencies = {
				'user:write': ['user:read'],
				'list:write': ['list:read'],
				'event:write': ['event:read'],
				'community:write': ['community:read'],
			};

			if (element.checked) {
				const scope = element.value;

				if (dependencies[scope]) {
					dependencies[scope].forEach(function (dependency) {
						const dependencyCheckbox = document.querySelector('input[value="' + dependency + '"]');
						if (dependencyCheckbox && !dependencyCheckbox.checked) {
							dependencyCheckbox.checked = true;
						}
					});
				}
			} else {
				const scope = element.value;
				for (const [writeScope, readDependencies] of Object.entries(dependencies)) {
					if (readDependencies.includes(scope)) {
						const writeScopeCheckbox = document.querySelector('input[value="' + writeScope + '"]');
						if (writeScopeCheckbox && writeScopeCheckbox.checked) {
							writeScopeCheckbox.checked = false;
						}
					}
				}
			}
		},
		maskOAuth2ClientSecret: function () {
			var clientSecretField = $("#client_secret");

			if (clientSecretField.length === 0) {
				return;
			}

			var originalSecret = clientSecretField.text().trim();
			if (!originalSecret || originalSecret.match(/^\*+$/)) {
				return;
			}

			clientSecretField.data('actual-secret', originalSecret);

			var maskedSecret = Array(Math.min(originalSecret.length + 1, 33)).join('*');
			clientSecretField.text(maskedSecret);
			clientSecretField.addClass('masked');
			clientSecretField.css({
				'font-family': 'monospace',
				'word-break': 'break-all'
			});

			var toggleButton = $('<button type="button" class="btn btn-sm btn-default" id="toggleClientSecret" title="Show or hide the client secret"><i class="fas fa-eye"></i> Show Secret</button>');
			clientSecretField.after(toggleButton);
			$("#toggleClientSecret").on("click", function (e) {
				e.preventDefault();
				AspenDiscovery.Admin.toggleMaskOAuth2ClientSecret();
			});
		},
		toggleMaskOAuth2ClientSecret: function () {
			var clientSecretField = $("#client_secret");
			var toggleButton = $("#toggleClientSecret");
			var isVisible = clientSecretField.data('visible') === true;

			if (isVisible) {
				var actualSecret = clientSecretField.data('actual-secret');
				var maskedSecret = Array(Math.min(actualSecret.length + 1, 33)).join('*');
				clientSecretField.text(maskedSecret);
				clientSecretField.addClass('masked').removeClass('unmasked');
				toggleButton.html('<i class="fas fa-eye"></i> Show Secret');
				clientSecretField.data('visible', false);
			} else {
				var actualSecret = clientSecretField.data('actual-secret');
				clientSecretField.text(actualSecret);
				clientSecretField.addClass('unmasked').removeClass('masked');
				toggleButton.html('<i class="fas fa-eye-slash"></i> Hide Secret');
				clientSecretField.data('visible', true);
			}
		},
		populateFromILS: function (ils, objectType) {
			function getMunicipalityTypeFromKey(key) {
				var lastChar = key.charAt(key.length - 1);
				if (lastChar === 'C') return 'city';
				if (lastChar === 'T') return 'town';
				if (lastChar === 'V') return 'village';
				return null;
			}

			if (ils === "symphony") {
				if (objectType === "municipalities") {
					AspenDiscovery.Admin.showFullPageLoadingOverlay('Populating from ILS, this may take a while. Please wait...');

					$.ajax({
						url: Globals.path + "/Admin/AJAX",
						type: 'GET',
						data: {
							method: 'getILSMetadata',
						},
						success: function (response) {
							response.forEach(function (entry) {
								var key = entry.key;
								var municipalityType = getMunicipalityTypeFromKey(key);
								var municipalityName = key.slice(2, -1);

								if (municipalityType === null) {
									return; // skip entries that don't end in C, T, or V
								}

								addNewmunicipalities(); // existing generated function

								var $newRow = $('#municipalities tbody tr').last();

								$newRow.find('input[name^="municipalities_municipality"]').val(municipalityName);
								$newRow.find('input[name^="municipalities_ilsMunicipality"]').val(key);
								$newRow.find('select[name^="municipalities_municipalityType"]').val(municipalityType);
								$newRow.find('input[name^="municipalities_selfRegAllowed"]').prop('checked', true);
							});

							$('#aspenFullPageLoadingOverlay').remove();
						},
						error: function () {
							$('#aspenFullPageLoadingOverlay').remove();
							AspenDiscovery.showMessage(__('Error'), __('Could not populate from ILS.'));
						}
					});
				} else if (objectType === "countyCodes") {
					AspenDiscovery.Admin.showFullPageLoadingOverlay('Populating from ILS, this may take a while. Please wait...');

					$.ajax({
						url: Globals.path + "/Admin/AJAX",
						type: 'GET',
						data: {
							method: 'getILSMetadata',
						},
						success: function (response) {
							var seenCodes = new Set();

							response.forEach(function (entry) {
								seenCodes.add(entry.key.slice(0, 2));
							});

							var sortedCodes = Array.from(seenCodes).sort();

							sortedCodes.forEach(function (countyCode) {
								addNewcountyCodes(); // existing generated function

								var $newRow = $('#countyCodes tbody tr').last();

								$newRow.find('input[name^="countyCodes_countyCode"]').val(countyCode);
							});

							$('#aspenFullPageLoadingOverlay').remove();
						},
						error: function () {
							$('#aspenFullPageLoadingOverlay').remove();
							AspenDiscovery.showMessage(__('Error'), __('Could not populate from ILS.'));
						}
					});
				}
			}
		},
		showFullPageLoadingOverlay: function (message) {
			if ($('#aspenFullPageLoadingOverlay').length) {
				return; // already showing, don't stack multiple overlays
			}
			var $overlay = $(
				'<div id="aspenFullPageLoadingOverlay" style="' +
				'position: fixed; top: 0; left: 0; width: 100%; height: 100%; ' +
				'background: rgba(0, 0, 0, 0.5); z-index: 99999; ' +
				'display: flex; align-items: center; justify-content: center; ' +
				'flex-direction: column;">' +
				'<i class="fas fa-spinner fa-spin fa-3x" style="color: #fff;"></i>' +
				'<div style="color: #fff; margin-top: 15px; font-size: 1.1em;">' +
				(message || 'Loading...') +
				'</div>' +
				'</div>'
			);
			$('body').append($overlay);
		},
		updateStaffRegFormForCategory: function() {
			const container = document.getElementById('staffRegistrationFormContainer');
			const categoryMeta = container ? JSON.parse(container.dataset.patronCategoryMeta || '{}') : {};
			const childNeedsGuarantor = container ? container.dataset.childNeedsGuarantor === '1' : false;
			const select = document.getElementById('category_idSelect');
			const categoryId = select ? select.value : '';
			const meta = categoryMeta[categoryId] || {};
			const isOrg = meta.category_type === 'I';
			const canBeGuarantee = !!meta.can_be_guarantee;
			const guarantorRequired = childNeedsGuarantor && (meta.category_type === 'C' || canBeGuarantee);

			['borrower_title', 'borrower_firstname', 'borrower_sex'].forEach(function(field) {
				const row = document.getElementById('propertyRow' + field);
				if (row) row.style.display = isOrg ? 'none' : '';
			});

			const surnameLabel = document.querySelector('label[for="borrower_surname"]');
			if (surnameLabel) surnameLabel.textContent = isOrg ? 'Name' : 'Surname';

			const identityTitle = document.getElementById('panelToggle_identitySection');
			if (identityTitle) identityTitle.textContent = isOrg ? 'Organisation Identity' : 'Identity';

			const guarantorPanel = document.getElementById('panelStatus_Guarantor');
			if (guarantorPanel) guarantorPanel.style.display = canBeGuarantee ? '' : 'none';

			const guarantorInput = document.getElementById('guarantorPatronId');
			if (guarantorInput) {
				guarantorInput.required = guarantorRequired;
				guarantorInput.classList.toggle('required', guarantorRequired);
			}
		},
		updateAvailable2FAAssignToUserByOptions: function () {
			const accountSelect = document.getElementById('accountProfileIdSelect');
			const assignSelect = document.getElementById('assignToUsersBySelect');
			if (!accountSelect || !assignSelect) return;

			const selectedOption = accountSelect.options[accountSelect.selectedIndex];
			const selectedLabel = selectedOption ? selectedOption.text.trim() : '';

			const patronTypeOption = assignSelect.querySelector('option[value="patronType"]');
			const accountProfileOption = assignSelect.querySelector('option[value="accountProfile"]');

			if (!patronTypeOption || !accountProfileOption) return;

			if (selectedLabel.toLowerCase() === 'admin') {
				// Disable patronType and force role when account profile label is "admin"
				patronTypeOption.disabled = true;

				// If value assignment fails for any reason, force via selected flag
				if (assignSelect.value !== 'role' && assignSelect.value !== 'accountProfile') {
					assignSelect.value = 'accountProfile';
					accountProfileOption.selected = true;
				}

				// Trigger change in case other UI logic depends on this select
				assignSelect.dispatchEvent(new Event('change', {bubbles: true}));
			} else {
				// Re-enable patronType for non-admin labels
				patronTypeOption.disabled = false;
			}
		},
		updateLiDAThemeBaseColors: function () {
			const mode = $('#baseModeSelect option:selected').val();
			const isLight = (mode !== 'dark');

			const bg = isLight ? '#f3f4f6' : '#111827';
			const text = isLight ? '#1c1917' : '#f3f4f6';
			$('#backgroundColor, #backgroundColorHex').val(bg);
			$('#textColor, #textColorHex').val(text);

			['primaryColor', 'secondaryColor', 'tertiaryColor'].forEach(function (f) {
				AspenDiscovery.Admin.checkContrast(f, 'backgroundColor', true, 3.0);
			});
		},
		populateLiDAThemeFromWebTheme: function () {
			const themeId = $('#extendsWebThemeIdSelect option:selected').val();
			if (!themeId || themeId === '-1' || themeId === '') {
				return;
			}
			$.getJSON('/AspenLiDA/Themes', {objectAction: 'getWebThemeData', themeId: themeId}, function (response) {
				if (!response.success) {
					return;
				}
				const d = response.data;

				$('#baseModeSelect').val(d.isDarkColorScheme ? 'dark' : 'light');
				AspenDiscovery.Admin.updateLiDAThemeBaseColors();

				['primaryColor', 'primaryTextColor',
					'secondaryColor', 'secondaryTextColor',
					'tertiaryColor', 'tertiaryTextColor',
					'headerLogoBackgroundColorApp'].forEach(function (field) {
					if (d[field]) {
						$('#' + field).val(d[field]);
						$('#' + field + 'Hex').val(d[field]);
						$('#' + field + '-default').prop('checked', false);
					}
				});

				AspenDiscovery.Admin.updateLiDAThemeBaseColors();
				AspenDiscovery.Admin.checkContrast('primaryTextColor', 'primaryColor', false, 3.5);
				AspenDiscovery.Admin.checkContrast('secondaryTextColor', 'secondaryColor', false, 3.5);
				AspenDiscovery.Admin.checkContrast('tertiaryTextColor', 'tertiaryColor', false, 3.5);

				if (d.headerLogoAlignmentApp) {
					$('#headerLogoAlignmentAppSelect').val(d.headerLogoAlignmentApp);
				}

				['logoApp', 'headerLogoApp'].forEach(function (field) {
					if (d[field]) {
						$('#' + field + '_existing').val(d[field]);
						$('#importFile-label-' + field).val(d[field]);
						const $row = $('#propertyRow' + field);
						const $img = $row.find('img').first();
						const src = '/files/thumbnail/' + d[field];
						if ($img.length) {
							$img.attr('src', src).show();
						} else {
							$row.find('.input-group').before(
								$('<img>').attr({src: src, alt: 'Selected Image for ' + field, style: 'display:block'})
							);
						}
					}
				});
			});
		},
		toggleBrandedAppThemeOptions: function () {
			const useIndividualThemes = $("#useIndividualThemes").prop("checked");
			if (useIndividualThemes) {
				$('#propertyRowoverallTheme').show();
			} else {
				$('#propertyRowoverallTheme').hide();
			}
		},
	};
}(AspenDiscovery.Admin || {}));