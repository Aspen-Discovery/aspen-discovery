AspenDiscovery.Account = (function () {

	// noinspection JSUnusedGlobalSymbols
	return {
		ajaxCallback: null,
		closeModalOnAjaxSuccess: false,
		showCovers: null,
		currentHoldSource: null,
		currentCheckoutsSource: null,

		addAccountLink: function () {
			var url = Globals.path + "/MyAccount/AJAX?method=getAddAccountLinkForm";
			AspenDiscovery.Account.ajaxLightbox(url, true);
		},

		/**
		 * Creates a new list in the system for the active user.
		 *
		 * Called from createListForm.tpl
		 * @returns {boolean}
		 */
		addList: function () {
			let form = $("#addListForm");
			let source = form.find("input[name=source]").val();
			let sourceId = form.find("input[name=sourceId]").val();
			let isPublic = form.find("#public").prop("checked");
			let isSearchable = false;
			let searchableControl = $("#searchable");
			let isDisplayListAuthor = false;
			let customAuthorName = '';
			if (searchableControl) {
				isSearchable = searchableControl.prop("checked");
				if (isSearchable) {
					let displayListAuthorControl = $("#displayListAuthor");
					if (displayListAuthorControl) {
						isDisplayListAuthor = displayListAuthorControl.prop("checked");
						if (isDisplayListAuthor) {
							customAuthorName = form.find("input[name=customAuthorName]").val();
						}
					}
				}
			}

			var titleInput = form.find("input[name=title]");
			var title;
			if (titleInput.length > 0) {
				title = titleInput.val();
			} else {
				title = $('#listTitle option:selected').text();
			}

			var addToListGroupOption = $('#addToListGroup-Options').val();
			var addToListGroupNewName = $('#addToListGroup-NewName').val();
			var addToListGroupNested = $('#addToListGroup-Nested').val();

			var desc = $("#listDesc").val();
			var url = Globals.path + "/MyAccount/AJAX";
			var params = {
				'method': 'addList',
				title: title,
				public: isPublic,
				searchable: isSearchable,
				displayListAuthor: isDisplayListAuthor,
				customAuthorName: customAuthorName,
				desc: desc,
				source: source,
				sourceId: sourceId,
				addToListGroupOption: addToListGroupOption,
				addToListGroupNewName: addToListGroupNewName,
				addToListGroupNested: addToListGroupNested
			};
			// noinspection JSUnresolvedFunction
			$.getJSON(url, params, function (data) {
				if (data.success) {
					AspenDiscovery.showMessage(__('Added Successfully'), data.message, true, true);
				} else {
					AspenDiscovery.showMessage(__('Error'), data.message);
				}
			}).fail(AspenDiscovery.ajaxFail);
			return false;
		},

		/**
		 * Do an ajax process, but only if the user is logged in.
		 * If the user is not logged in, force them to log in and then do the process.
		 * Can also be called without the ajax callback to just login and not go anywhere
		 *
		 * @param trigger
		 * @param ajaxCallback
		 * @param closeModalOnAjaxSuccess
		 * @returns {boolean}
		 */
		ajaxLogin: function (trigger, ajaxCallback, closeModalOnAjaxSuccess) {

			if (Globals.loggedIn) {
				if (ajaxCallback !== undefined && typeof (ajaxCallback) === "function") {
					ajaxCallback();
				} else if (AspenDiscovery.Account.ajaxCallback != null && typeof (AspenDiscovery.Account.ajaxCallback) === "function") {
					AspenDiscovery.Account.ajaxCallback();
					AspenDiscovery.Account.ajaxCallback = null;
				}
			} else {
				if (Globals.bypassAspenLoginForSSO && Globals.ssoLoginUrl !== '') {
					window.location = Globals.ssoLoginUrl + '&followupModule=' + Globals.activeModule + '&followupAction=' + Globals.activeAction;
				} else {
					var multiStep = false;
					var loginLink = false;
					if (ajaxCallback !== undefined && typeof (ajaxCallback) === "function") {
						multiStep = true;
					}
					AspenDiscovery.Account.ajaxCallback = ajaxCallback;
					AspenDiscovery.Account.closeModalOnAjaxSuccess = closeModalOnAjaxSuccess;
					var dialogTitle = "Sign In";
					if (trigger !== undefined && trigger !== null) {
						dialogTitle = trigger.attr("title") ? trigger.attr("title") : trigger.data("title");
						loginLink = trigger.data('login');
					}
					var getLoginFormUrl = Globals.path + '/MyAccount/AJAX?method=getLoginForm';
					if (multiStep && !loginLink) {
						getLoginFormUrl += "&multiStep=true";
					}
					$.getJSON(getLoginFormUrl, function (data) {
						if (data.success === true) {
							AspenDiscovery.showMessageWithButtons(data.title, data.body, data.buttons, data.closeDestination === undefined, data.closeDestination);
						} else {
							AspenDiscovery.showMessage(data.title, data.message);
						}
					});
				}
			}
			return false;
		},

		changeLinkedAccount: function () {
			var patronId = $("#patronId option:selected").val();
			document.location.href = AspenDiscovery.buildUrl(document.location.origin + document.location.pathname, 'patronId', patronId);
		},

		exportCheckouts: function (source, sort) {
			var url = Globals.path + "/MyAccount/AJAX?method=exportCheckouts&source=" + source;
			if (sort !== undefined) {
				url += "&sort=" + sort;
			}
			document.location.href = url;
			return false;
		},

		exportHolds: function (source, availableHoldsSort, unavailableHoldsSort) {
			var url = Globals.path + "/MyAccount/AJAX?method=exportHolds&source=" + source;
			if (availableHoldsSort !== undefined) {
				url += "&availableHoldsSort=" + availableHoldsSort;
			}
			if (unavailableHoldsSort !== undefined) {
				url += "&unavailableHoldsSort=" + unavailableHoldsSort;
			}
			document.location.href = url;
			return false;
		},


		exportOnlySelectedHolds: function (source, availableHoldsSort, unavailableHoldsSort) {
			var url = Globals.path + "/MyAccount/AJAX?method=exportHolds&source=" + source;
			var selectedTitles = AspenDiscovery.getSelectedTitles();

			if (selectedTitles && selectedTitles.length > 0) {
				sessionStorage.setItem('selectedHolds', JSON.stringify(selectedTitles));
				url += "&selectedHolds=" + encodeURIComponent(JSON.stringify(selectedTitles));
			}
			if (availableHoldsSort !== undefined) {
				url += "&availableHoldsSort=" + availableHoldsSort;
			}
			if (unavailableHoldsSort !== undefined) {
				url += "&unavailableHoldsSort=" + unavailableHoldsSort;
			}
			document.location.href = url;
			AspenDiscovery.Account.clearSelectedTitles();
			return false;
		},

		exportOnlySelectedCheckouts: function (source, sort) {
			var url = Globals.path + "/MyAccount/AJAX?method=exportCheckouts&source=" + source;
			var selectedTitles = AspenDiscovery.getSelectedTitles();

			if (selectedTitles && selectedTitles.length > 0) {
				sessionStorage.setItem('selectedCheckouts', JSON.stringify(selectedTitles));
				url += "&selectedCheckouts=" + encodeURIComponent(JSON.stringify(selectedTitles));
			}
			if (sort !== undefined) {
				url += "&sort=" + sort;
			}
			document.location.href = url;
			AspenDiscovery.Account.clearSelectedTitles();
			return false;
		},

		clearSelectedTitles: function() {
			$('input[type="checkbox"]:checked').prop('checked', false);
		},

		followLinkIfLoggedIn: function (trigger, linkDestination) {
			if (trigger === undefined) {
				alert(__('You must provide the trigger to follow a link after logging in.'));
			}
			var jqTrigger = $(trigger);
			if (linkDestination === undefined) {
				linkDestination = jqTrigger.attr("href");
			}
			this.ajaxLogin(jqTrigger, function () {
				document.location = linkDestination;
			}, true);
			return false;
		},

		//Force the current page to be reloaded from the source
		reloadCheckouts: function () {
			var source = 'all';
			if (AspenDiscovery.Account.currentCheckoutsSource != null) {
				source = AspenDiscovery.Account.currentCheckoutsSource;
			}
			document.body.style.cursor = "wait";
			var url = Globals.path + "/MyAccount/AJAX?method=getCheckouts&source=" + source + "&refreshCheckouts=true";
			// noinspection JSUnresolvedFunction
			$.getJSON(url, function (data) {
				document.body.style.cursor = "default";
				if (data.success) {
					$('#accountLoadTime').html(data.checkoutInfoLastLoaded);
					$("#" + source + "CheckoutsPlaceholder").html(data.checkouts);
					if (data.showCostSavings && source === 'all') {
						// noinspection JSUnresolvedReference
						$("#costSavingsPlaceholder").html(data.costSavingsMessage);
					}
				} else {
					$("#" + source + "CheckoutsPlaceholder").html(data.message);
				}
			}).fail(AspenDiscovery.ajaxFail);
			return false;
		},

		loadCheckouts(source, sort, showCovers, selectedUser, page) {
			AspenDiscovery.Account.currentCheckoutsSource = source;
			let url = Globals.path + "/MyAccount/AJAX?method=getCheckouts&source=" + source;
			if (selectedUser || selectedUser == "") {
				url += "&selectedUserCheckouts=" + selectedUser;
			}

			if (sort !== undefined) {
				url += "&sort=" + sort;
			}
			if (showCovers !== undefined) {
				url += "&showCovers=" + showCovers;
			}
			if (page !== undefined) {
				url += "&page=" + page;
			}
			const stateObj = {
				page: 'Checkouts',
				source: source,
				sort: sort,
				showCovers: showCovers,
				selectedUserCheckouts: selectedUser,
				pageNumber: page
			};
			let newUrl = AspenDiscovery.buildUrl(document.location.origin + document.location.pathname, 'source', source);
			if (page !== undefined) {
				newUrl = AspenDiscovery.buildUrl(newUrl, 'page', page);
			}
			if (document.location.href) {
				let label = 'Checkouts';
				if (source === 'ils') {
					label = 'Physical Checkouts';
				} else if (source === 'overdrive') {
					label = 'OverDrive Checkouts';
				} else if (source === 'hoopla') {
					label = 'Hoopla Checkouts';
				} else if (source === 'cloud_library') {
					label = 'Cloud Library Checkouts';
				} else if (source === 'axis360') {
					label = 'Boundless Checkouts';
				} else if (source === 'palace_project') {
					label = 'Palace Project Checkouts';
				}
				history.pushState(stateObj, label, newUrl);
			}
			document.body.style.cursor = "wait";
			// noinspection JSUnresolvedFunction
			$.getJSON(url, function (data) {
				document.body.style.cursor = "default";
				if (data.success) {
					// noinspection JSUnresolvedReference
					$('#accountLoadTime').html(data.checkoutInfoLastLoaded);
					// noinspection JSUnresolvedReference
					$("#" + source + "CheckoutsPlaceholder").html(data.checkouts);
					// noinspection JSUnresolvedReference
					if (data.showCostSavings && source === 'all') {
						// noinspection JSUnresolvedReference
						$("#costSavingsPlaceholder").html(data.costSavingsMessage);
					}
					AspenDiscovery.Account.loadMenuData();
					AspenDiscovery.goToAnchor("topOfList");
				} else {
					$("#" + source + "CheckoutsPlaceholder").html(data.message);
				}
			}).fail(AspenDiscovery.ajaxFail);
			return false;
		},

		//Force the current page to be reloaded from the source
		reloadHolds: function () {
			var source = 'all';
			if (AspenDiscovery.Account.currentHoldSource != null) {
				source = AspenDiscovery.Account.currentHoldSource;
			}
			document.body.style.cursor = "wait";
			var url = Globals.path + "/MyAccount/AJAX?method=getHolds&source=" + source + "&refreshHolds=true";
			// noinspection JSUnresolvedFunction
			$.getJSON(url, function (data) {
				document.body.style.cursor = "default";
				if (data.success) {
					$('#accountLoadTime').html(data.holdInfoLastLoaded);
					$("#" + source + "HoldsPlaceholder").html(data.holds);
				} else {
					$("#" + source + "HoldsPlaceholder").html(data.message);
				}
			}).fail(AspenDiscovery.ajaxFail);
			return false;
		},

		loadHolds: function (source, availableHoldSort, unavailableHoldSort, showCovers, selectedUser, filters) {
			var url = Globals.path + "/MyAccount/AJAX?method=getHolds";

			if (selectedUser || selectedUser == "") {
				url += "&selectedUser=" + selectedUser;
			}

			if (availableHoldSort !== undefined) {
				url += "&availableHoldSort=" + availableHoldSort;
			}
			if (unavailableHoldSort !== undefined) {
				url += "&unavailableHoldSort=" + unavailableHoldSort;
			}
			if (showCovers === undefined || showCovers === null) {
				let showCoversCtl = $('#hideCovers_all');
				if (showCoversCtl.length > 0) {
					showCovers = showCoversCtl.prop('checked') ? 'false' : 'true';
				}
			}
			if (showCovers !== undefined && showCovers !== null) {
				url += "&showCovers=" + showCovers;
			}

			if (filters === undefined) {
				//Grab the current state
				let selectOptions = $('#holdsFilterRow select');
				if (selectOptions.length > 0) {
					filters = {};
					selectOptions.each(function() {
						let key = $(this).attr('id').replace('HoldFilter_', '');
						filters[key] = $(this).val() || [];
					});
				}
			}
			if (filters !== undefined) {
				url += "&" + AspenDiscovery.buildQueryString(filters);
			}

			var stateObj = {
				page: 'Holds',
				availableHoldSort: availableHoldSort,
				unavailableHoldSort: unavailableHoldSort,
				showCovers: showCovers,
				selectedUser: selectedUser
			};
			var newUrl = document.location.origin + document.location.pathname;
			if (document.location.href) {
				history.replaceState(stateObj, 'Holds', newUrl);
			}
			document.body.style.cursor = "wait";
			// noinspection JSUnresolvedFunction
			$.getJSON(url, function (data) {
				document.body.style.cursor = "default";
				if (data.success) {
					$('#accountLoadTime').html(data.holdInfoLastLoaded);
					$("#allHoldsPlaceholder").html(data.holds);
					$("#holdsFiltersBar").html(data.filterOptions);
					AspenDiscovery.Account.loadMenuData();
				} else {
					$("#allHoldsPlaceholder").html(data.message);
				}
			}).fail(AspenDiscovery.ajaxFail);
			return false;
		},

		loadBookings: function () {
			const url = Globals.path + '/MyAccount/AJAX?method=loadBookings';
			document.body.style.cursor = 'wait';
			$.getJSON(url, function (data) {
				document.body.style.cursor = 'default';
				if (data.success) {
					$('#bookingsPlaceholder').html(data.bookings);
				} else {
					$('#bookingsPlaceholder').html(data.message);
				}
			}).fail(AspenDiscovery.ajaxFail);
			return false;
		},

		updateBookingForm: function (userId, bookingId) {
			AspenDiscovery.loadingMessage();
			$.getJSON(Globals.path + '/MyAccount/AJAX?method=getUpdateBookingForm&userId=' + userId + '&bookingId=' + bookingId, function (data) {
				AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
			}).fail(AspenDiscovery.ajaxFail);
			return false;
		},

		submitUpdateBooking: function () {
			const form = document.getElementById('updateBookingForm');
			if (!form) return false;
			const params = $(form).serialize();
			AspenDiscovery.loadingMessage();
			$.getJSON(Globals.path + '/MyAccount/AJAX?method=submitUpdateBooking&' + params, function (data) {
				AspenDiscovery.showMessage(data.title, data.body, data.success);
				if (data.success) {
					AspenDiscovery.Account.loadBookings();
				}
			}).fail(AspenDiscovery.ajaxFail);
			return false;
		},

		confirmCancelBooking: function (userId, bookingId) {
			AspenDiscovery.loadingMessage();
			$.getJSON(Globals.path + '/MyAccount/AJAX?method=confirmCancelBooking&userId=' + userId + '&bookingId=' + bookingId, function (data) {
				AspenDiscovery.showMessageWithButtons(data.title, data.body, data.buttons);
			}).fail(AspenDiscovery.ajaxFail);
			return false;
		},

		cancelBooking: function (userId, bookingId) {
			if (Globals.loggedIn) {
				AspenDiscovery.loadingMessage();
				$.getJSON(Globals.path + '/MyAccount/AJAX?method=cancelBooking&userId=' + userId + '&bookingId=' + bookingId, function (data) {
					AspenDiscovery.showMessage(data.title, data.body, false, false);
					if (data.success) {
						AspenDiscovery.Account.loadBookings();
					}
				}).fail(AspenDiscovery.ajaxFail);
			} else {
				this.ajaxLogin(null, function () {
					AspenDiscovery.Account.cancelBooking(userId, bookingId);
				}, false);
			}
			return false;
		},

		loadReadingHistory: function (selectedUser, sort, page, showCovers, filter) {
			var url = Globals.path + "/MyAccount/AJAX?method=getReadingHistory&patronId=" + selectedUser;
			if (sort !== undefined) {
				url += "&sort=" + sort;
			}
			if (page !== undefined) {
				url += "&page=" + page;
			} else {
				page = 1;
			}
			if (showCovers !== undefined) {
				url += "&showCovers=" + showCovers;
			}
			if (filter !== undefined) {
				url += "&readingHistoryFilter=" + filter;
			}
			var stateObj = {
				page: 'ReadingHistory',
				pageNumber: page,
				selectedUser: selectedUser,
				sort: sort,
				showCovers: showCovers,
				readingHistoryFilter: filter
			};
			var newUrl = AspenDiscovery.buildUrl(document.location.origin + document.location.pathname, 'selectedUser', selectedUser);
			newUrl = AspenDiscovery.buildUrl(newUrl, 'page', page);
			if (filter !== undefined) {
				newUrl = AspenDiscovery.buildUrl(newUrl, 'readingHistoryFilter', filter);
			}
			if (document.location.href) {
				var label = 'Reading History page '.page;
				history.pushState(stateObj, label, newUrl);
			}
			document.body.style.cursor = "wait";
			// noinspection JSUnresolvedFunction
			$.getJSON(url, function (data) {
				document.body.style.cursor = "default";
				if (data.success) {
					$("#readingHistoryListPlaceholder").html(data.readingHistory);
					if (data.showCostSavings) {
						// noinspection JSUnresolvedReference
						$("#costSavingsPlaceholder").html(data.costSavingsMessage);
					}
					AspenDiscovery.goToAnchor("topOfList");
				} else {
					$("#readingHistoryListPlaceholder").html(data.message);
				}
			}).fail(AspenDiscovery.ajaxFail);
			return false;
		},

		loadListData: function () {
			var url = Globals.path + "/MyAccount/AJAX?method=getListData&activeModule=" + Globals.activeModule + '&activeAction=' + Globals.activeAction;
			$.getJSON(url, function (data) {
				$("#lists-placeholder").html(data.lists);
			});
			return false;
		},

		loadRatingsData: function () {
			var url = Globals.path + "/MyAccount/AJAX?method=getRatingsData&activeModule=" + Globals.activeModule + '&activeAction=' + Globals.activeAction;
			$.getJSON(url, function (data) {
				$(".ratings-placeholder").html(data.ratings);
				$(".notInterested-placeholder").html(data.notInterested);
			});
			return false;
		},

		loadMenuData: function () {
			var totalCheckouts = 0;
			var totalHolds = 0;
			var totalAvailableHolds = 0;
			var totalFines = 0;
			var totalEnrolledCampaigns = 0;
			if (Globals.hasILSConnection) {
				var ilsUrl = Globals.path + "/MyAccount/AJAX?method=getMenuDataIls&activeModule=" + Globals.activeModule + '&activeAction=' + Globals.activeAction;
				$.getJSON(ilsUrl, function (data) {
					if (data.success) {
						// noinspection JSDeprecatedSymbols
						var summary = data.summary;
						$(".ils-checkouts-placeholder").html(summary.numCheckedOut);
						totalCheckouts += parseInt(summary.numCheckedOut);
						$(".checkouts-placeholder").html(totalCheckouts);
						if (summary.numOverdue > 0) {
							$(".ils-overdue-placeholder").html(summary.numOverdue);
							$(".ils-overdue").show();
						} else {
							$(".ils-overdue-placeholder").html("0");
						}
						$(".ils-holds-placeholder").html(Math.max(0, summary.numHolds));
						totalHolds += parseInt(summary.numHolds);
						$(".holds-placeholder").html(totalHolds);
						if (summary.numAvailableHolds > 0) {
							$(".ils-available-holds-placeholder").html(summary.numAvailableHolds);
							$(".ils-available-holds").show();
							totalAvailableHolds += parseInt(summary.numAvailableHolds);
						} else {
							$(".ils-available-holds-placeholder").html("0");
						}
						$(".available-holds-placeholder").html(totalAvailableHolds);
						$(".readingHistory-placeholder").html(summary.readingHistory);
						if (summary.hasUpdatedSavedSearches) {
							$(".saved-searches-placeholder").html(summary.savedSearches);
							$(".newSavedSearchBadge").show();
						} else {
							$(".newSavedSearchBadge").hide();
						}

						$(".materialsRequests-placeholder").html(summary.materialsRequests);
						$(".expirationNotice-placeholder").html(summary.expirationNotice);
						$(".finesBadge-placeholder").html(summary.finesBadge);
					}
				});
			}
			if (Globals.hasCloudLibraryConnection) {
				var cloudLibraryUrl = Globals.path + "/MyAccount/AJAX?method=getMenuDataCloudLibrary&activeModule=" + Globals.activeModule + '&activeAction=' + Globals.activeAction;
				$.getJSON(cloudLibraryUrl, function (data) {
					if (data.success) {
						$(".cloud_library-checkouts-placeholder").html(data.summary.numCheckedOut);
						totalCheckouts += parseInt(data.summary.numCheckedOut);
						$(".checkouts-placeholder").html(totalCheckouts);
						$(".cloud_library-holds-placeholder").html(data.summary.numHolds);
						totalHolds += parseInt(data.summary.numHolds);
						$(".holds-placeholder").html(totalHolds);
						if (data.summary.numAvailableHolds > 0) {
							$(".cloud_library-available-holds-placeholder").html(data.summary.numAvailableHolds);
							$(".cloud_library-available-holds").show();
							totalAvailableHolds += parseInt(data.summary.numAvailableHolds);
						}
						$(".available-holds-placeholder").html(totalAvailableHolds);
					}
				});
			}
			if (Globals.hasAxis360Connection) {
				var axis360Url = Globals.path + "/MyAccount/AJAX?method=getMenuDataAxis360&activeModule=" + Globals.activeModule + '&activeAction=' + Globals.activeAction;
				$.getJSON(axis360Url, function (data) {
					if (data.success) {
						$(".axis360-checkouts-placeholder").html(data.summary.numCheckedOut);
						totalCheckouts += parseInt(data.summary.numCheckedOut);
						$(".checkouts-placeholder").html(totalCheckouts);
						$(".axis360-holds-placeholder").html(data.summary.numHolds);
						totalHolds += parseInt(data.summary.numHolds);
						$(".holds-placeholder").html(totalHolds);
						if (data.summary.numAvailableHolds > 0) {
							$(".axis360-available-holds-placeholder").html(data.summary.numAvailableHolds);
							$(".axis360-available-holds").show();
							totalAvailableHolds += parseInt(data.summary.numAvailableHolds);
						}
						$(".available-holds-placeholder").html(totalAvailableHolds);
					}
				});
			}
			if (Globals.hasHooplaConnection) {
				var hooplaUrl = Globals.path + "/MyAccount/AJAX?method=getMenuDataHoopla&activeModule=" + Globals.activeModule + '&activeAction=' + Globals.activeAction;
				$.getJSON(hooplaUrl, function (data) {
					if (data.success) {
						$(".hoopla-checkouts-placeholder").html(data.summary.numCheckedOut);
						totalCheckouts += parseInt(data.summary.numCheckedOut);
						$(".checkouts-placeholder").html(totalCheckouts);
						$(".hoopla-holds-placeholder").html(data.summary.numHolds);
						totalHolds += parseInt(data.summary.numHolds);
						$(".holds-placeholder").html(totalHolds);
						if (data.summary.numAvailableHolds > 0) {
							$(".hoopla-available-holds-placeholder").html(data.summary.numAvailableHolds);
							$(".hoopla-available-holds").show();
							totalAvailableHolds += parseInt(data.summary.numAvailableHolds);
						}
						$(".available-holds-placeholder").html(totalAvailableHolds);
					}
				});
			}
			if (Globals.hasOverDriveConnection) {
				var overdriveUrl = Globals.path + "/MyAccount/AJAX?method=getMenuDataOverDrive&activeModule=" + Globals.activeModule + '&activeAction=' + Globals.activeAction;
				$.getJSON(overdriveUrl, function (data) {
					if (data.success) {
						$(".overdrive-checkouts-placeholder").html(data.summary.numCheckedOut);
						totalCheckouts += parseInt(data.summary.numCheckedOut);
						$(".checkouts-placeholder").html(totalCheckouts);
						$(".overdrive-holds-placeholder").html(data.summary.numHolds);
						totalHolds += parseInt(data.summary.numHolds);
						$(".holds-placeholder").html(totalHolds);
						if (data.summary.numAvailableHolds > 0) {
							$(".overdrive-available-holds-placeholder").html(data.summary.numAvailableHolds);
							$(".overdrive-available-holds").show();
							totalAvailableHolds += parseInt(data.summary.numAvailableHolds);
						}
						$(".available-holds-placeholder").html(totalAvailableHolds);
					}
				});
			}
			if (Globals.hasPalaceProjectConnection) {
				var palaceProjectUrl = Globals.path + "/MyAccount/AJAX?method=getMenuDataPalaceProject&activeModule=" + Globals.activeModule + '&activeAction=' + Globals.activeAction;
				$.getJSON(palaceProjectUrl, function (data) {
					if (data.success) {
						$(".palace_project-checkouts-placeholder").html(data.summary.numCheckedOut);
						totalCheckouts += parseInt(data.summary.numCheckedOut);
						$(".checkouts-placeholder").html(totalCheckouts);
						$(".palace_project-holds-placeholder").html(data.summary.numHolds);
						totalHolds += parseInt(data.summary.numHolds);
						$(".holds-placeholder").html(totalHolds);
						if (data.summary.numAvailableHolds > 0) {
							$(".palace_project-available-holds-placeholder").html(data.summary.numAvailableHolds);
							$(".palace_project-available-holds").show();
							totalAvailableHolds += parseInt(data.summary.numAvailableHolds);
						}
						$(".available-holds-placeholder").html(totalAvailableHolds);
					}
				});
			}
			var campaignsUrl = Globals.path + "/MyAccount/AJAX?method=getEnrolledCampaigns&activeModule=" + Globals.activeModule + '&activeAction=' + Globals.activeAction;
			$.getJSON(campaignsUrl, function (data) {
				if (data.success) {
					$(".enrolled-campaigns-placeholder").html(data.numCampaigns);
				}
			})
			var userSearchesUrl = Globals.path + "/MyAccount/AJAX?method=getMenuDataSearches&activeModule=" + Globals.activeModule + '&activeAction=' + Globals.activeAction;
			$.getJSON(userSearchesUrl, function (data) {
				if (data.success) {
					$(".saved-searches-count-placeholder").html(data.numSavedSearches);
					$(".recent-searches-count-placeholder").html(data.numRecentSearches);
				}
			})
			return false;
		},

		preProcessLogin: function () {
			var username = $("#username").val(),
				password = $("#password").val(),
				loginErrorElem = $('#loginError');
			if (!username || !password) {
				loginErrorElem
					.text($("#missingLoginPrompt").text())
					.show();
				return false;
			}
			if (AspenDiscovery.hasLocalStorage()) {
				var rememberMe = $("#rememberMe").prop('checked');
				var showPwd = $('#showPwd').prop('checked');
				if (rememberMe) {
					window.localStorage.setItem('lastUserName', username);
					window.localStorage.setItem('lastPwd', password);
					window.localStorage.setItem('showPwd', showPwd);
					window.localStorage.setItem('rememberMe', rememberMe);
				} else {
					window.localStorage.removeItem('lastUserName');
					window.localStorage.removeItem('lastPwd');
					window.localStorage.removeItem('showPwd');
					window.localStorage.removeItem('rememberMe');
				}
			}
			return true;
		},

		processAjaxLogin: function (ajaxCallback) {
			if (this.preProcessLogin()) {
				var username = $("#username").val();
				var password = $("#password").val();
				var rememberMe = $("#rememberMe").prop('checked');
				var loginErrorElem = $('#loginError');
				var loadingElem = $('#loading');
				var multiStep = $('#multiStep').val();
				var ldapLoginObj = $('#ldapLogin');
				if (ldapLoginObj !== undefined) {
					ldapLogin = ldapLoginObj.val()
				} else {
					ldapLogin = "";
				}
				var url = Globals.path + "/AJAX/JSON?method=loginUser";
				var params = {username: username, password: password, rememberMe: rememberMe, ldapLogin: ldapLogin};
				if (!Globals.opac && AspenDiscovery.hasLocalStorage()) {
					var showCovers = window.localStorage.getItem('showCovers') || false;
					if (showCovers && showCovers.length > 0) { // if there is a set value, pass it back with the login info
						params.showCovers = showCovers
					}
				}
				var module = Globals.activeModule;
				var action = Globals.activeAction;

				var referer;
				if ((module === "WebBuilder") && ((action === "BasicPage") || (action === "PortalPage") || (action === "GrapesPage"))) {
					referer = "/MyAccount/Home";
				} else if ((module === "Search") && (action === "Home")) {
					referer = "/MyAccount/Home";
				} else if ((module === "MyAccount") && (action === "InitiateResetPin" || action === 'CompletePinReset' || action === 'EmailResetPin') || (action === "SelfReg")) {
					referer = "/MyAccount/Home";
				} else {
					referer = window.location;
				}

				loginErrorElem.hide();
				loadingElem.show();
				// noinspection JSUnresolvedFunction
				$.post(url, params, function (response) {
					if (response.result.success === true) {
						loadingElem.hide();
						$('#loginLinkIcon').removeClass('fa-sign-in-alt').addClass('fa-user');
						$('#login-button-label').html(response.result.name);
						$('#logoutLink').show();

						if (AspenDiscovery.Account.closeModalOnAjaxSuccess) {
							AspenDiscovery.closeLightbox();
						}

						Globals.loggedIn = true;
						var doReloading = true;
						if (ajaxCallback !== undefined && typeof (ajaxCallback) === "function") {
							doReloading = false;
							ajaxCallback();
						} else if (AspenDiscovery.Account.ajaxCallback !== undefined && typeof (AspenDiscovery.Account.ajaxCallback) === "function") {
							doReloading = false;
							AspenDiscovery.Account.ajaxCallback();
							AspenDiscovery.Account.ajaxCallback = null;
						}
						if (multiStep !== 'true') {
							window.location.replace(referer);
						} else {
							if (doReloading) {
								$('.modal-body').html(__('Loading...'));
								$(".modal-title").text(__('Loading...'));
							}
						}
					} else if (response.result.success === false && response.result.passwordExpired === true) {
						AspenDiscovery.showMessageWithButtons(response.result.title, response.result.body, response.result.buttons);
						$('#resetPin').validate();
					} else if (response.result.success === false && response.result.enroll2FA === true) {
						AspenDiscovery.showMessageWithButtons(response.result.title, response.result.body, response.result.buttons);
					} else if (response.result.success === false && response.result.has2FA === true) {
						AspenDiscovery.showMessageWithButtons(response.result.title, response.result.body, response.result.buttons);
					} else {
						loadingElem.hide();
						loginErrorElem.html(response.result.message).show();
					}
				}, 'json').fail(function () {
					loadingElem.hide();
					loginErrorElem.text(__('There was an error processing your login, please try again.')).show();
				})
			}
			return false;
		},

		showMinimalSelfRegForm: function (trigger, ajaxCallback) {
			AspenDiscovery.Account.ajaxCallback = ajaxCallback;
			const url = Globals.path + '/MyAccount/AJAX?method=getMinimalSelfRegForm';
			$.getJSON(url, function (data) {
				if (data.success === true) {
					AspenDiscovery.showMessageWithButtons(data.title, data.body, data.buttons);
				} else {
					AspenDiscovery.showMessage(data.title, data.message);
				}
			});
			return false;
		},

		processMinimalSelfReg: function (form) {
			const errorElem = $('#minimalSelfRegError');
			errorElem.hide();
			const url = Globals.path + "/MyAccount/AJAX?method=processMinimalSelfReg";
			$.post(url, $(form).serialize(), function (response) {
				if (response.success !== true) {
					errorElem.html(response.message).show();
					return;
				}

				const ajaxCallback = AspenDiscovery.Account.ajaxCallback;
				if (typeof ajaxCallback === "function") {
					AspenDiscovery.Account.ajaxCallback = null;
					AspenDiscovery.showMessage(response.title, response.message, false);
					ajaxCallback();
					return;
				}

				AspenDiscovery.showMessageWithButtons(response.title, response.body, response.buttons, true);
			}, 'json').fail(function () {
				errorElem.text(__("There was an error processing your registration, please try again.")).show();
			});
			return false;
		},

		processAddLinkedUser: function () {
			if (this.preProcessLogin()) {
				var username = $("#username").val();
				var password = $("#password").val();
				var loginErrorElem = $('#loginError');
				var url = Globals.path + "/MyAccount/AJAX?method=addAccountLink";
				loginErrorElem.hide();
				$.ajax({
					url: url,
					data: {username: username, password: password},
					success: function (response) {
						if (response.success === true) {
							AspenDiscovery.showMessage(response.title, response.message, true, response.success);
						} else {
							loginErrorElem.html(response.message);
							loginErrorElem.show();
						}
					},
					error: function () {
						loginErrorElem.text(__('There was an error processing the account, please try again.')).show();
					},
					dataType: 'json',
					type: 'post'
				});
			}
			return false;
		},


		removeLinkedUser: function (idToRemove) {
			if (confirm(__('Are you sure you want to stop managing this account?'))) {
				var url = Globals.path + "/MyAccount/AJAX?method=removeAccountLink&idToRemove=" + idToRemove;
				$.getJSON(url, function (data) {
					if (data.success === true) {
						AspenDiscovery.showMessage(data.title, data.message, true, true);
					} else {
						AspenDiscovery.showMessage(data.title, data.message);
					}
				});
			}
			return false;
		},

		removeManagingAccount: function (idToRemove) {
			if (confirm(__('Are you sure you want to break the link with this account?'))) {
				var url = Globals.path + "/MyAccount/AJAX?method=removeManagingAccount&idToRemove=" + idToRemove;
				$.getJSON(url, function (data) {
					if (data.success === true) {
						AspenDiscovery.showMessageWithButtons(__('Linked Account Removed'), data.message, data.modalButtons, true);
					} else {
						AspenDiscovery.showMessage(__('Unable to Remove Account Link'), data.message);
					}
				});
			}
			return false;
		},

		//CALL FOR ON CLICK, INITIAL MODAL POPUP
		disableAccountLinkingPopup: function () {
			var url = Globals.path + "/MyAccount/AJAX?method=disableAccountLinkingInfo";
			AspenDiscovery.loadingMessage();
			$.getJSON(url, function (data) {
				AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
			}).fail(AspenDiscovery.ajaxFail);
			return false;
		},

		//CALL FOR HITTING ACCEPT ON POPUP - GOES TO TOGGLEACCOUNTLINKING AJAX
		toggleAccountLinkingAccept: function () {
			var url = Globals.path + "/MyAccount/AJAX?method=toggleAccountLinking";
			AspenDiscovery.loadingMessage();
			$.getJSON(url, function (data) {
				AspenDiscovery.showMessageWithButtons(data.title, data.message, data.modalButtons, data.success);
			});
			return false;
		},

		allowAccountLink: function () {
			var url = Globals.path + "/MyAccount/AJAX";
			var params = {
				method: "allowAccountLink"
			};
			$.getJSON(url, params, function (data) {
				AspenDiscovery.showMessage(data.title, data.message, data.success, data.success);
			}).fail(AspenDiscovery.ajaxFail);
			return false;
		},

		redirectLinkedAccounts: function () {
			window.location.href = Globals.path + "/MyAccount/LinkedAccounts";
			var url = Globals.path + "/MyAccount/AJAX";
			var params = {
				method: "allowAccountLink" //dismisses "confirm_linked_accts" message but we won't display "link accepted" message
			};
			$.getJSON(url, params).fail(AspenDiscovery.ajaxFail);
			return false;
		},

		redirectPinReset: function () {
			window.location.href = Globals.path + "/MyAccount/ResetPinPage";
		},

		renewTitle: function (patronId, recordId, renewIndicator) {
			if (Globals.loggedIn) {
				AspenDiscovery.loadingMessage();
				// noinspection JSUnresolvedFunction
				$.getJSON(Globals.path + "/MyAccount/AJAX?method=renewCheckout&patronId=" + patronId + "&recordId=" + recordId + "&renewIndicator=" + renewIndicator, function (data) {
					if (data.modalButtons) {
						AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
					} else {
						AspenDiscovery.showMessage(data.title, data.modalBody, data.success, data.success); // automatically close when successful
					}
				}).fail(AspenDiscovery.ajaxFail)
			} else {
				this.ajaxLogin(null, function () {
					this.renewTitle(renewIndicator);
				}, false)
			}
			return false;
		},

		confirmRenewalFee: function (patronId, recordId, renewIndicator) {
			if (Globals.loggedIn) {
				AspenDiscovery.loadingMessage();
				// noinspection JSUnresolvedFunction
				$.getJSON(Globals.path + "/MyAccount/AJAX?method=renewCheckout&patronId=" + patronId + "&recordId=" + recordId + "&renewIndicator=" + renewIndicator + "&confirmedRenewal=true", function (data) {
					if (data.modalButtons) {
						AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
					} else {
						AspenDiscovery.showMessage(data.title, data.modalBody, data.success, data.success); // automatically close when successful
					}
				}).fail(AspenDiscovery.ajaxFail)
			} else {
				this.ajaxLogin(null, function () {
					this.confirmRenewalFee(renewIndicator);
				}, false)
			}
			return false;
		},

		renewAll: function () {
			if (Globals.loggedIn) {
				if (confirm(__('Renew All Items?'))) {
					AspenDiscovery.loadingMessage();
					// noinspection JSUnresolvedFunction
					$.getJSON(Globals.path + "/MyAccount/AJAX?method=renewAll", function (data) {
						var reload = data.success || (data.renewed > 0);
						if (data.modalButtons) {
							AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
						} else {
							AspenDiscovery.showMessage(data.title, data.modalBody, reload, reload); // automatically close when successful
						}
					}).fail(AspenDiscovery.ajaxFail);
				}
			} else {
				this.ajaxLogin(null, this.renewAll, true);
				//auto close so that if user opts out of renew, the login window closes; if the users continues, follow-up operations will reopen modal
			}
			return false;
		},

		confirmRenewalFeeAll: function () {
			if (Globals.loggedIn) {
				AspenDiscovery.loadingMessage();
				// noinspection JSUnresolvedFunction
				$.getJSON(Globals.path + "/MyAccount/AJAX?method=renewAll&confirmedRenewal=true", function (data) {
					if (data.modalButtons) {
						AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
					} else {
						AspenDiscovery.showMessage(data.title, data.modalBody, data.success, data.success); // automatically close when successful
					}
				}).fail(AspenDiscovery.ajaxFail)
			} else {
				this.ajaxLogin(null, function () {
					this.confirmRenewalFeeAll();
				}, false)
			}
			return false;
		},

		renewSelectedTitles: function () {
			if (Globals.loggedIn) {
				var selectedTitles = AspenDiscovery.getSelectedTitles();
				if (selectedTitles) {
					if (confirm(__('Renew selected Items?'))) {
						AspenDiscovery.loadingMessage();
						// noinspection JSUnresolvedFunction
						$.getJSON(Globals.path + "/MyAccount/AJAX?method=renewSelectedItems&" + selectedTitles, function (data) {
							var reload = data.success || (data.renewed > 0);
							if (data.modalButtons) {
								AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
							} else {
								AspenDiscovery.showMessage(data.title, data.modalBody, reload, reload); // automatically close when successful
							}
						}).fail(AspenDiscovery.ajaxFail);
					}
				}
			} else {
				this.ajaxLogin(null, this.renewSelectedTitles, true);
				//auto close so that if user opts out of renew, the login window closes; if the users continues, follow-up operations will reopen modal
			}
			return false
		},

		confirmRenewalFeeSelected: function () {
			if (Globals.loggedIn) {
				var selectedTitles = AspenDiscovery.getSelectedTitles();
				AspenDiscovery.loadingMessage();
				// noinspection JSUnresolvedFunction
				$.getJSON(Globals.path + "/MyAccount/AJAX?method=renewSelectedItems&" + selectedTitles + "&confirmedRenewal=true", function (data) {
					if (data.modalButtons) {
						AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
					} else {
						AspenDiscovery.showMessage(data.title, data.modalBody, data.success, data.success); // automatically close when successful
					}
				}).fail(AspenDiscovery.ajaxFail)
			} else {
				this.ajaxLogin(null, function () {
					this.confirmRenewalFeeSelected();
				}, false)
			}
			return false;
		},

		ajaxLightbox: function (urlToDisplay, requireLogin) {
			if (requireLogin === undefined) {
				requireLogin = false;
			}
			if (requireLogin && !Globals.loggedIn) {
				AspenDiscovery.Account.ajaxLogin(null, function () {
					AspenDiscovery.Account.ajaxLightbox(urlToDisplay, requireLogin);
				}, false);
			} else {
				AspenDiscovery.loadingMessage();
				// noinspection JSUnresolvedFunction
				$.getJSON(urlToDisplay, function (data) {
					if (data.success) {
						data = data.result;
					}
					AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
				}).fail(AspenDiscovery.ajaxFail);
			}
			return false;
		},

		confirmCancelHold: function (patronId, recordId, holdIdToCancel, isIll) {
			AspenDiscovery.loadingMessage();
			// noinspection JSUnresolvedFunction
			$.getJSON(Globals.path + "/MyAccount/AJAX?method=confirmCancelHold&patronId=" + patronId + "&recordId=" + recordId + "&cancelId=" + holdIdToCancel + "&isIll=" + isIll, function (data) {
				AspenDiscovery.showMessageWithButtons(data.title, data.body, data.buttons); // automatically close when successful
			}).fail(AspenDiscovery.ajaxFail);

			return false
		},

		cancelHold: function (patronId, recordId, holdIdToCancel, isIll) {
			if (Globals.loggedIn) {
				AspenDiscovery.loadingMessage();
				// noinspection JSUnresolvedFunction
				$.getJSON(Globals.path + "/MyAccount/AJAX?method=cancelHold&patronId=" + patronId + "&recordId=" + recordId + "&cancelId=" + holdIdToCancel + "&isIll=" + isIll, function (data) {
					AspenDiscovery.showMessage(data.title, data.body, data.success);
					if (data.success) {
						var tmpRecordId = recordId.replace('.', '_').replace('~', '_');
						var tmpHoldIdToCancel = holdIdToCancel.replace('.', '_').replace('~', '_').replace(' ', '_').replace(':', '_');
						var holdClass = '.ilsHold_' + tmpRecordId + '_' + tmpHoldIdToCancel;
						$(holdClass).hide();
						AspenDiscovery.Account.loadMenuData();
					} else {
						AspenDiscovery.showMessage(data.title, data.message);
					}
				}).fail(AspenDiscovery.ajaxFail)
			} else {
				this.ajaxLogin(null, function () {
					AspenDiscovery.Account.cancelHold(patronId, recordId, holdIdToCancel, isIll)
				}, false);
			}
			//AspenDiscovery.Account.reloadHolds();

			return false
		},

		confirmCancelHoldSelected: function (patronId, recordId, cancelId) {
			if (Globals.loggedIn) {
				AspenDiscovery.loadingMessage();
				// noinspection JSUnresolvedFunction
				$.getJSON(Globals.path + "/MyAccount/AJAX?method=confirmCancelHoldSelected&patronId=" + patronId + "&recordId=" + recordId + "&cancelId=" + cancelId, function (data) {
					AspenDiscovery.showMessageWithButtons(data.title, data.body, data.buttons); // automatically close when successful
				}).fail(AspenDiscovery.ajaxFail);
			} else {
				this.ajaxLogin(null, this.confirmCancelHoldSelected, true);
				//auto close so that if user opts out of cancelling, the login window closes; if the users continues, follow-up operations will reopen modal
			}
			return false
		},

		cancelHoldSelected: function (patronId, recordId, cancelId) {
			if (Globals.loggedIn) {
				var selectedTitles = AspenDiscovery.getSelectedTitles();
				if (selectedTitles) {
					AspenDiscovery.loadingMessage();
					// noinspection JSUnresolvedFunction
					$.getJSON(Globals.path + "/MyAccount/AJAX?method=cancelHoldSelectedItems&" + selectedTitles, function (data) {
						if (data.success) {
							AspenDiscovery.Account.reloadHolds();
							AspenDiscovery.showMessage(data.title, data.message, true, false);
						} else {
							AspenDiscovery.showMessage(data.title, data.message);
						}
					}).fail(AspenDiscovery.ajaxFail);
				}
			} else {
				this.ajaxLogin(null, this.cancelHoldSelected, true);
				//auto close so that if user opts out of cancelling, the login window closes; if the users continues, follow-up operations will reopen modal
			}
			return false
		},

		confirmCancelHoldAll: function (caller) {
			if (Globals.loggedIn) {
				AspenDiscovery.loadingMessage();
				// noinspection JSUnresolvedFunction
				$.getJSON(Globals.path + "/MyAccount/AJAX?method=confirmCancelHoldAll", function (data) {
					AspenDiscovery.showMessageWithButtons(data.title, data.body, data.buttons); // automatically close when successful
				}).fail(AspenDiscovery.ajaxFail);
			} else {
				this.ajaxLogin(null, this.confirmCancelHoldAll, true);
				//auto close so that if user opts out of cancelling, the login window closes; if the users continues, follow-up operations will reopen modal
			}
			return false
		},

		cancelHoldAll: function () {
			if (Globals.loggedIn) {
				AspenDiscovery.loadingMessage();
				// noinspection JSUnresolvedFunction
				$.getJSON(Globals.path + "/MyAccount/AJAX?method=cancelAllHolds", function (data) {
					if (data.success) {
						AspenDiscovery.Account.reloadHolds();
						AspenDiscovery.showMessage(data.title, data.message, true, false);
					} else {
						AspenDiscovery.showMessage(data.title, data.message);
					}
				}).fail(AspenDiscovery.ajaxFail);
			} else {
				this.ajaxLogin(null, this.cancelHoldAll, true);
				//auto close so that if user opts out of canceling, the login window closes; if the users continues, follow-up operations will reopen modal
			}
			AspenDiscovery.Account.reloadHolds();
			return false;
		},

		confirmReplaceHold: function (patronId, recordId, pickupLocationId, isIll) {
			AspenDiscovery.loadingMessage();
			// noinspection JSUnresolvedFunction
			$.getJSON(Globals.path + "/MyAccount/AJAX?method=confirmReplaceHold&patronId=" + patronId + "&recordId=" + recordId + "&pickupLocationId=" + pickupLocationId + "&isIll=" + isIll, function (data) {
				AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons); // automatically close when successful
			}).fail(AspenDiscovery.ajaxFail);

			return false
		},

		replaceHold: function (patronId, recordId, pickupLocationId, isIll) {
			if (!pickupLocationId) {
				pickupLocationId = $('#newPickupLocation').val()
			}
			if (Globals.loggedIn) {
				AspenDiscovery.loadingMessage();
				// noinspection JSUnresolvedFunction
				$.getJSON(Globals.path + "/MyAccount/AJAX?method=replaceHold&patronId=" + patronId + "&recordId=" + recordId + "&pickupLocationId=" + pickupLocationId + "&isIll=" + isIll, function (data) {
					AspenDiscovery.showMessage(data.title, data.body, data.success);
					if (data.success) {
						AspenDiscovery.Account.reloadHolds();
						AspenDiscovery.showMessage(data.title, data.body, data.success);
					} else {
						AspenDiscovery.showMessage(data.title, data.message);
					}
				}).fail(AspenDiscovery.ajaxFail)
			} else {
				this.ajaxLogin(null, function () {
					AspenDiscovery.Account.replaceHold(patronId, recordId, pickupLocationId, isIll)
				}, false);
			}

			return false
		},

		changeAccountSort: function (newSort, sortParameterName) {
			if (typeof sortParameterName === 'undefined') {
				sortParameterName = 'accountSort'
			}
			var paramString = AspenDiscovery.replaceQueryParam(sortParameterName, newSort);
			location.replace(location.pathname + paramString)
		},

		changeHoldPickupLocation: function (patronId, recordId, holdId, currentLocation, currentSublocation, source) {
			if (Globals.loggedIn) {
				AspenDiscovery.loadingMessage();
				$.getJSON(Globals.path + "/MyAccount/AJAX?method=getChangeHoldLocationForm&patronId=" + patronId + "&recordId=" + recordId + "&holdId=" + holdId + "&currentLocation=" + currentLocation + "&currentSublocation=" + currentSublocation + "&source=" + source, function (data) {
					AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons)
				});
			} else {
				AspenDiscovery.Account.ajaxLogin(null, function () {
					return AspenDiscovery.Account.changeHoldPickupLocation(patronId, recordId, holdId, currentLocation, currentSublocation, source);
				}, false);
			}
			return false;
		},

		deleteSearch: function (searchId) {
			if (!Globals.loggedIn) {
				AspenDiscovery.Account.ajaxLogin(null, function () {
					AspenDiscovery.Searches.saveSearch(searchId);
				}, false);
			} else {
				var url = Globals.path + "/MyAccount/AJAX";
				var params = "method=deleteSearch&searchId=" + encodeURIComponent(searchId);
				$.getJSON(url + '?' + params,
					function (data) {
						if (data.result) {
							AspenDiscovery.showMessage(__('Success'), data.message);
						} else {
							AspenDiscovery.showMessage(__('Error'), data.message);
						}
					}
				);
			}
			return false;
		},

		doChangeHoldLocation: function () {
			var url = Globals.path + "/MyAccount/AJAX";
			var params = {
				'method': 'changeHoldLocation'
				, patronId: $('#patronId').val()
				, recordId: $('#recordId').val()
				, holdId: $('#holdId').val()
				, newLocation: $('#newPickupLocation').val()
				, newSublocation: $('#pickupSublocation').val()
			};

			// noinspection JSUnresolvedFunction
			$.getJSON(url, params, function (data) {
				if (data.success) {
					AspenDiscovery.showMessage(__('Success'), data.message, true, true);
				} else {
					AspenDiscovery.showMessage(__('Error'), data.message);
				}
			}).fail(AspenDiscovery.ajaxFail);
		},

		freezeHold: function (patronId, recordId, holdId, promptForReactivationDate, isAlreadyFrozen, caller) {
			AspenDiscovery.loadingMessage();
			var url = Globals.path + '/MyAccount/AJAX';
			var params = {
				patronId: patronId
				, recordId: recordId
				, holdId: holdId
				, isAlreadyFrozen:isAlreadyFrozen
			};
			if (promptForReactivationDate) {
				//Prompt the user for the date they want to reactivate the hold
				params['method'] = 'getReactivationDateForm'; // set method for this form
				// noinspection JSUnresolvedFunction
				$.getJSON(url, params, function (data) {
					AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons)
				}).fail(AspenDiscovery.ajaxFail);

			} else {
				var popUpBoxTitle = $(caller).text() || "Freezing Hold"; // freezing terminology can be customized, so grab text from click button: caller
				AspenDiscovery.showMessage(popUpBoxTitle, "Updating your hold.  This may take a minute.");
				params['method'] = 'freezeHold'; //set method for this ajax call
				// noinspection JSUnresolvedFunction
				$.getJSON(url, params, function (data) {
					if (data.success) {
						AspenDiscovery.Account.reloadHolds();
						AspenDiscovery.showMessage(data.title, data.message, true, true);
					} else {
						AspenDiscovery.showMessage(data.title, data.message);
					}
				}).fail(AspenDiscovery.ajaxFail);
			}
		},

		// called by ReactivationDateForm when fn freezeHold above has promptForReactivationDate is set
		doFreezeHoldWithReactivationDate: function (caller) {
			var popUpBoxTitle = $(caller).text() || "Freezing Hold"; // freezing terminology can be customized, so grab text from click button: caller
			var reactivateDate = $("#reactivationDate").val();
			if (!reactivateDate) {
				reactivateDate = $("#maxFreezeFormattedDate").val();
			}
			var params = {
				'method': 'freezeHold'
				, patronId: $('#patronId').val()
				, recordId: $('#recordId').val()
				, holdId: $("#holdId").val()
				, reactivationDate: reactivateDate
				, isAlreadyFrozen: $("#isAlreadyFrozen").val()
			};
			var url = Globals.path + '/MyAccount/AJAX';
			AspenDiscovery.showMessage(popUpBoxTitle, "Updating your hold.  This may take a minute.");
			// noinspection JSUnresolvedFunction
			$.getJSON(url, params, function (data) {
				if (data.success) {
					AspenDiscovery.showMessage(data.title, data.message, true, true);
				} else {
					AspenDiscovery.showMessage(data.title, data.message);
				}
			}).fail(AspenDiscovery.ajaxFail);
		},

		confirmFreezeHoldSelected: function (patronId, recordId, holdId, promptForReactivationDate) {
			if (Globals.loggedIn) {
				AspenDiscovery.loadingMessage();
				// noinspection JSUnresolvedFunction
				$.getJSON(Globals.path + "/MyAccount/AJAX?method=confirmFreezeHoldSelected&patronId=" + patronId + "&recordId=" + recordId + "&holdId=" + holdId + "&reactivationDate=" + promptForReactivationDate, function (data) {
					AspenDiscovery.showMessageWithButtons(data.title, data.body, data.buttons); // automatically close when successful
				}).fail(AspenDiscovery.ajaxFail);
			} else {
				this.ajaxLogin(null, this.confirmFreezeHoldSelected, true);
				//auto close so that if user opts out of freezing, the login window closes; if the users continues, follow-up operations will reopen modal
			}
			return false
		},

		freezeHoldSelected: function (patronId, recordId, holdId) {
			if (Globals.loggedIn) {
				var selectedTitles = AspenDiscovery.getSelectedTitles();
				if (selectedTitles) {
					AspenDiscovery.loadingMessage();
					// noinspection JSUnresolvedFunction
					$.getJSON(Globals.path + "/MyAccount/AJAX?method=freezeHoldSelectedItems&" + selectedTitles, function (data) {
						if (data.success) {
							AspenDiscovery.Account.reloadHolds();
							AspenDiscovery.showMessage(data.title, data.message, true, false);
						} else {
							AspenDiscovery.showMessage(data.title, data.message);
						}
					}).fail(AspenDiscovery.ajaxFail);
				}
			} else {
				this.ajaxLogin(null, this.freezeHoldSelected, true);
				//auto close so that if user opts out of freezing, the login window closes; if the users continues, follow-up operations will reopen modal
			}
			return false
		},

		doFreezeSelectedWithReactivationDate: function (patronId, recordId, holdId) {
			var reactivationDate = $("#reactivationDate").val();
			var selectedTitles = AspenDiscovery.getSelectedTitles();
			if (selectedTitles) {
				AspenDiscovery.loadingMessage();
				// noinspection JSUnresolvedFunction
				$.getJSON(Globals.path + "/MyAccount/AJAX?method=freezeHoldSelectedItems&" + selectedTitles + "&reactivationDate=" + reactivationDate, function (data) {
					if (data.success) {
						AspenDiscovery.Account.reloadHolds();
						AspenDiscovery.showMessage(data.title, data.message, true, false);
					} else {
						AspenDiscovery.showMessage(data.title, data.message);
					}
				}).fail(AspenDiscovery.ajaxFail);
			}
		},

		confirmFreezeHoldAll: function (userId, promptForReactivationDate) {
			if (Globals.loggedIn) {
				AspenDiscovery.loadingMessage();
				// noinspection JSUnresolvedFunction
				$.getJSON(Globals.path + "/MyAccount/AJAX?method=confirmFreezeHoldAll&patronId=" + userId + "&reactivationDate=" + promptForReactivationDate, function (data) {
					AspenDiscovery.showMessageWithButtons(data.title, data.body, data.buttons); // automatically close when successful
				}).fail(AspenDiscovery.ajaxFail);
			} else {
				this.ajaxLogin(null, this.confirmFreezeHoldAll, true);
				//auto close so that if user opts out of freezing, the login window closes; if the users continues, follow-up operations will reopen modal
			}
			return false
		},

		freezeHoldAll: function (userId, caller) {
			if (Globals.loggedIn) {
				AspenDiscovery.loadingMessage();
				// noinspection JSUnresolvedFunction
				$.getJSON(Globals.path + "/MyAccount/AJAX?method=freezeHoldAll&patronId=" + userId, function (data) {
					if (data.success) {
						AspenDiscovery.Account.reloadHolds();
						AspenDiscovery.showMessage(data.title, data.message, true, false);
					} else {
						AspenDiscovery.showMessage(data.title, data.message);
					}
				}).fail(AspenDiscovery.ajaxFail);
			} else {
				this.ajaxLogin(null, this.freezeHoldAll, true);
				//auto close so that if user opts out of freezing, the login window closes; if the users continues, follow-up operations will reopen modal
			}
			return false;
		},

		doFreezeAllWithReactivationDate: function (userId) {
			var reactivationDate = $("#reactivationDate").val();
			AspenDiscovery.loadingMessage();
			// noinspection JSUnresolvedFunction
			$.getJSON(Globals.path + "/MyAccount/AJAX?method=freezeHoldAll&patronId=" + userId + "&reactivationDate=" + reactivationDate, function (data) {
				if (data.success) {
					AspenDiscovery.Account.reloadHolds();
					AspenDiscovery.showMessage(data.title, data.message, true, false);
				} else {
					AspenDiscovery.showMessage(data.title, data.message);
				}
			}).fail(AspenDiscovery.ajaxFail);
		},

		confirmThawHoldSelected: function (patronId, recordId, holdId) {
			if (Globals.loggedIn) {
				AspenDiscovery.loadingMessage();
				// noinspection JSUnresolvedFunction
				$.getJSON(Globals.path + "/MyAccount/AJAX?method=confirmThawHoldSelected&patronId=" + patronId + "&recordId=" + recordId + "&holdId=" + holdId, function (data) {
					AspenDiscovery.showMessageWithButtons(data.title, data.body, data.buttons); // automatically close when successful
				}).fail(AspenDiscovery.ajaxFail);
			} else {
				this.ajaxLogin(null, this.confirmThawHoldSelected, true);
				//auto close so that if user opts out of thawing, the login window closes; if the users continues, follow-up operations will reopen modal
			}
			return false
		},

		thawHoldSelected: function (patronId, recordId, holdId, caller) {
			if (Globals.loggedIn) {
				var selectedTitles = AspenDiscovery.getSelectedTitles();
				if (selectedTitles) {
					AspenDiscovery.loadingMessage();
					// noinspection JSUnresolvedFunction
					$.getJSON(Globals.path + "/MyAccount/AJAX?method=thawHoldSelectedItems&" + selectedTitles, function (data) {
						if (data.success) {
							AspenDiscovery.Account.reloadHolds();
							AspenDiscovery.showMessage(data.title, data.message, true, false);
						} else {
							AspenDiscovery.showMessage(data.title, data.message);
						}
					}).fail(AspenDiscovery.ajaxFail);
				}
			} else {
				this.ajaxLogin(null, this.thawHoldSelected, true);
				//auto close so that if user opts out of thawing, the login window closes; if the users continues, follow-up operations will reopen modal
			}
			return false
		},

		confirmThawHoldAll: function (userId) {
			if (Globals.loggedIn) {
				AspenDiscovery.loadingMessage();
				// noinspection JSUnresolvedFunction
				$.getJSON(Globals.path + "/MyAccount/AJAX?method=confirmThawHoldAll&patronId=" + userId, function (data) {
					AspenDiscovery.showMessageWithButtons(data.title, data.body, data.buttons); // automatically close when successful
				}).fail(AspenDiscovery.ajaxFail);
			} else {
				this.ajaxLogin(null, this.confirmThawHoldAll, true);
				//auto close so that if user opts out of thawing, the login window closes; if the users continues, follow-up operations will reopen modal
			}
			return false
		},

		thawHoldAll: function (userId, caller) {
			if (Globals.loggedIn) {
				AspenDiscovery.loadingMessage();
				// noinspection JSUnresolvedFunction
				$.getJSON(Globals.path + "/MyAccount/AJAX?method=thawHoldAll&patronId=" + userId, function (data) {
					if (data.success) {
						AspenDiscovery.Account.reloadHolds();
						AspenDiscovery.showMessage(data.title, data.message, true, false);
					} else {
						AspenDiscovery.showMessage(data.title, data.message);
					}
				}).fail(AspenDiscovery.ajaxFail);
			} else {
				this.ajaxLogin(null, this.thawHoldAll, true);
				//auto close so that if user opts out of thawing, the login window closes; if the users continues, follow-up operations will reopen modal
			}
			return false;
		},

		getSelectedTitles: function (promptForSelectAll) {
			if (promptForSelectAll === undefined) {
				promptForSelectAll = true;
			}
			var selectedTitles = $("input.titleSelect:checked ");
			if (selectedTitles.length === 0 && promptForSelectAll && confirm(__('You have not selected any items, process all items?'))) {
				selectedTitles = $("input.titleSelect")
					.attr('checked', 'checked');
			}
			// noinspection UnnecessaryLocalVariableJS
			var queryString = selectedTitles.map(function () {
				return $(this).attr('name') + "=" + $(this).val();
			}).get().join("&");

			return queryString;
		},
		getSelectedLists: function (promptForSelectAll) {
			var selectedLists = $("input.listSelect:checked ");
			// noinspection UnnecessaryLocalVariableJS
			var queryString = selectedLists.map(function () {
				return $(this).attr('name') + "=" + $(this).val();
			}).get().join("&");

			return queryString;
		},

		filterOutLinkedUsers: function (filterType) {

			var selectedUser = $('#linkedUsersDropdown').val();
			var showCovers = $('#showCovers').prop('checked');
			if (filterType == "holds") {
				sessionStorage.setItem('selectedUser', selectedUser);
				var availableHoldSort = $('#availableHoldSort_' + AspenDiscovery.Account.currentHoldSource).val();
				var unavailableHoldSort = $('#unavailableHoldSort_' + AspenDiscovery.Account.currentHoldSource).val();
				AspenDiscovery.Account.loadHolds(AspenDiscovery.Account.currentHoldSource, availableHoldSort, unavailableHoldSort, showCovers, selectedUser, []);
			} else if (filterType === "checkouts") {
				sessionStorage.setItem('selectedUserCheckouts', selectedUser);
				var sort = $('#accountSort_' + AspenDiscovery.Account.currentCheckoutsSource).val();
				AspenDiscovery.Account.loadCheckouts(AspenDiscovery.Account.currentCheckoutsSource, sort, showCovers, selectedUser);
			}
		},


		saveSearch: function (searchId) {
			if (!Globals.loggedIn) {
				AspenDiscovery.Account.ajaxLogin(null, function () {
					AspenDiscovery.Account.saveSearch(searchId);
				}, false);
			} else {
				var url = Globals.path + "/MyAccount/AJAX";
				var params = {
					'method': 'saveSearch',
					'searchId': $('#searchId').val(),
					'title': $('#searchName').val()
				};
				// noinspection JSUnresolvedFunction
				$.getJSON(url, params,
					function (data) {
						if (data.success) {
							AspenDiscovery.showMessage(__('Saved Successfully'), data.message, data.modalButtons);
						} else {
							AspenDiscovery.showMessage(__('Error'), data.message);
						}
					}
				).fail(AspenDiscovery.ajaxFail);
			}
			return false;
		},

		showSearchToolbar: function (displayMode, showCovers, rssLink, excelLink, risLink, searchId, sortList) {
			var url = Globals.path + "/Search/AJAX";
			var params = {
				method: 'showSearchToolbar',
				displayMode: AspenDiscovery.Searches.displayMode,
				showCovers: showCovers,
				rssLink: rssLink,
				excelLink: excelLink,
				risLink: risLink,
				searchId: searchId,
				sortList: sortList
			};
			// noinspection JSUnresolvedFunction
			$.getJSON(url, params, function (data) {
				AspenDiscovery.showMessage(data.title, data.modalBody, false);
			}).fail(AspenDiscovery.ajaxFail);
		},

		showEmailSearchForm: function () {
			if (Globals.loggedIn) {
				var url = Globals.path + "/Search/AJAX";
				var params = {
					method: 'getEmailForm'
				};
				// noinspection JSUnresolvedFunction
				$.getJSON(url, params, function (data) {
					AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
				}).fail(AspenDiscovery.ajaxFail);
			} else {
				AspenDiscovery.Account.ajaxLogin(null, function () {
					return AspenDiscovery.Account.showEmailSearchForm();
				}, false);
			}

			return false;
		},

		showSaveSearchForm: function (searchId, reload = false) {
			if (Globals.loggedIn) {
				$('#searchToolsModal').modal('hide');
				AspenDiscovery.loadingMessage();
				var url = Globals.path + "/MyAccount/AJAX";
				var params = {
					method: 'getSaveSearchForm',
					searchId: searchId
				};

				// noinspection JSUnresolvedFunction
				$.getJSON(url, params, function (data) {
					AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons, reload);
				}).fail(AspenDiscovery.ajaxFail);
			} else {
				AspenDiscovery.Account.ajaxLogin(null, function () {
					return AspenDiscovery.Account.showSaveSearchForm(searchId);
				}, false);
			}
			return false;
		},

		showCreateListForm: function (source, sourceId,defaultGroupId) {
			if (Globals.loggedIn) {
				var url = Globals.path + "/MyAccount/AJAX";
				var params = {method: "getCreateListForm"};
				if (source !== undefined) {
					params.source = source;
				}
				if (sourceId !== undefined) {
					params.sourceId = sourceId;
				}
				if (defaultGroupId !== undefined) {
					params.defaultGroupId = defaultGroupId;
				}
				// noinspection JSUnresolvedFunction
				$.getJSON(url, params, function (data) {
					AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
				}).fail(AspenDiscovery.ajaxFail);
			} else {
				AspenDiscovery.Account.ajaxLogin($trigger, function () {
					return AspenDiscovery.Account.showCreateListForm(source, sourceId,defaultGroupId);
				}, false);
			}
			return false;
		},

		thawHold: function (patronId, recordId, holdId, caller) {
			var popUpBoxTitle = $(caller).text() || "Thawing Hold";  // freezing terminology can be customized, so grab text from click button: caller
			AspenDiscovery.showMessage(popUpBoxTitle, "Updating your hold.  This may take a minute.");
			var url = Globals.path + '/MyAccount/AJAX';
			var params = {
				'method': 'thawHold'
				, patronId: patronId
				, recordId: recordId
				, holdId: holdId
			};
			// noinspection JSUnresolvedFunction
			$.getJSON(url, params, function (data) {
				if (data.success) {
					AspenDiscovery.Account.reloadHolds();
					AspenDiscovery.showMessage(data.title, data.message, true, true);
				} else {
					AspenDiscovery.showMessage(data.title, data.message);
				}
			}).fail(AspenDiscovery.ajaxFail);
		},

		toggleShowCovers: function (showCovers) {
			this.showCovers = showCovers;
			var paramString = AspenDiscovery.replaceQueryParam('showCovers', this.showCovers ? 'on' : 'off'); // set variable
			if (!Globals.opac && AspenDiscovery.hasLocalStorage()) { // store setting in browser if not an opac computer
				window.localStorage.setItem('showCovers', this.showCovers ? 'on' : 'off');
			}
			location.replace(location.pathname + paramString); // reloads page without adding entry to history
		},

		validateCookies: function () {
			if (navigator.cookieEnabled === false) {
				$("#cookiesError").show();
			}
		},

		getMasqueradeForm: function () {
			AspenDiscovery.loadingMessage();
			var url = Globals.path + "/MyAccount/AJAX";
			var params = {method: "getMasqueradeAsForm"};
			// noinspection JSUnresolvedFunction
			$.getJSON(url, params, function (data) {
				AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons)
			}).fail(AspenDiscovery.ajaxFail);
			return false;
		},

		initiateMasquerade: function () {
			var url = Globals.path + "/MyAccount/AJAX";	
			// Get the visible cardNumber field using filter
			var cardNumber = $('[id="cardNumber"]').filter(':visible').val() || '';
			var username = $('[id="username"]').filter(':visible').val() || '';
			var params = {
				method: "initiateMasquerade",
				cardNumber: cardNumber,
				username: username
			};
			$('#masqueradeAsError').hide();
			$('#masqueradeLoading').show();
			// noinspection JSUnresolvedFunction
			$.getJSON(url, params, function (data) {
				if (data.success) {
					location.href = data.returnTo;
				} else {
					$('#masqueradeLoading').hide();
					$('#masqueradeAsError').html(data.error).show();
				}
			}).fail(AspenDiscovery.ajaxFail);
			return false;
		},

		initiateMasqueradeWithCardNumber: function (cardNumber, redirectPath) {
			redirectPath = typeof redirectPath !== 'undefined' ? redirectPath : '/MyAccount/Home';
			var url = Globals.path + "/MyAccount/AJAX";
			var params = {
				method: "initiateMasquerade",
				cardNumber: cardNumber
			};
			$('#masqueradeAsError').hide();
			$('#masqueradeLoading').show();
			$.getJSON(url, params, function (data) {
				if (data.success) {
					location.href = Globals.path + redirectPath;
				} else {
					$('#masqueradeLoading').hide();
					$('#masqueradeAsError').html(data.error).show();
				}
			}).fail(AspenDiscovery.ajaxFail);
		},

		endMasquerade: function () {
			var url = Globals.path + "/MyAccount/AJAX";
			var params = {method: "endMasquerade"};
			// noinspection JSUnresolvedFunction
			$.getJSON(url, params).done(function (data) {
				if (data.success) {
					if (data.returnTo !== '/MyAccount/Home') {
						var returnTo = data.returnTo;
					} else {
						var returnTo = Globals.path + '/MyAccount/Home';
					}
					location.href = returnTo;
				} else {
					// TO DO: Handle error if needed
				}
			}).fail(AspenDiscovery.ajaxFail);
			return false;
		},

		dismissMessage: function (messageId) {
			var url = Globals.path + "/MyAccount/AJAX";
			var params = {
				method: "dismissMessage",
				messageId: messageId
			};
			// noinspection JSUnresolvedFunction
			$.getJSON(url, params).fail(AspenDiscovery.ajaxFail);
			return false;
		},

		dismissSystemMessage: function (messageId) {
			var url = Globals.path + "/MyAccount/AJAX";
			var params = {
				method: "dismissSystemMessage",
				messageId: messageId
			};
			// noinspection JSUnresolvedFunction
			$.getJSON(url, params).fail(AspenDiscovery.ajaxFail);
			return false;
		},

		dismissHoldHelpMessages: function () {
			var url = Globals.path + "/MyAccount/AJAX";
			var params = {
				method: "dismissHoldHelpMessages"
			};
			// noinspection JSUnresolvedFunction
			$.getJSON(url, params).fail(AspenDiscovery.ajaxFail);
			$('.holdHelpMessage').hide();
			return false;
		},

		createGenericOrder: function (finesFormId, paymentType, transactionType, token) {
			var url = Globals.path + "/MyAccount/AJAX";

			var params = {
				method: "create" + paymentType + "Order",
				patronId: $(finesFormId + " input[name=patronId]").val(),
				type: transactionType
			};
			if (token) {
				params.token = token;
			}
			if (transactionType === 'donation') {

				if ($(finesFormId + " input[name=customAmount]").val()) {
					params.amount = $(finesFormId + " input[name=customAmount]").val();
				} else {
					params.amount = $(finesFormId + " input[name=predefinedAmount]:checked").val();
				}
				params.earmark = $(finesFormId + " select[name=earmark]").val();
				params.toLocation = $(finesFormId + " select[name=toLocation]").val();
				params.isDedicated = $(finesFormId + " input[name=shouldBeDedicated]:checked").val();
				params.dedicationType = $(finesFormId + " input[name=dedicationType]:checked").val();
				params.honoreeFirstName = $(finesFormId + " input[name=honoreeFirstName]").val();
				params.honoreeLastName = $(finesFormId + " input[name=honoreeLastName]").val();
				params.shouldBeNotified = $(finesFormId + " input[name=shouldBeNotified]:checked").val();
				params.notificationFirstName = $(finesFormId + " input[name=notificationFirstName]").val();
				params.notificationLastName = $(finesFormId + " input[name=notificationLastName]").val();
				params.notificationAddress = $(finesFormId + " input[name=notificationAddress]").val();
				params.notificationCity = $(finesFormId + " input[name=notificationCity]").val();
				params.notificationState = $(finesFormId + " input[name=notificationState]").val();
				params.notificationZip = $(finesFormId + " input[name=notificationZip]").val();
				params.firstName = $(finesFormId + " input[name=firstName]").val();
				params.lastName = $(finesFormId + " input[name=lastName]").val();
				params.isAnonymous = $(finesFormId + " input[name=makeAnonymous]:checked").val();
				params.emailAddress = $(finesFormId + " input[name=emailAddress]").val();
				params.settingId = $(finesFormId + " input[name=settingId]").val();
				params.address = $(finesFormId + " input[name=address]").val();
				params.address2 = $(finesFormId + " input[name=address2]").val();
				params.city = $(finesFormId + " input[name=city]").val();
				params.state = $(finesFormId + " input[name=state]").val();
				params.zip = $(finesFormId + " input[name=zip]").val();
			}

			if (paymentType === 'PayPalPayflow') {
				params.billingFirstName = $(finesFormId + " input[name=billingFirstName]").val();
				params.billingLastName = $(finesFormId + " input[name=billingLastName]").val();
				params.billingAddress = $(finesFormId + " input[name=billingStreet]").val();
				params.billingCity = $(finesFormId + " input[name=billingCity]").val();
				params.billingState = $(finesFormId + " input[name=billingState]").val();
				params.billingZip = $(finesFormId + " input[name=billingZip]").val();
			}

			$(finesFormId + " .selectedFine:checked").each(
				function () {
					var name = $(this).attr('name');
					params[name] = $(this).val();

					var fineAmount = $(finesFormId + " #amountToPay" + $(this).data("fine_id"));
					if (fineAmount) {
						params[fineAmount.attr('name')] = fineAmount.val();
					}
				}
			);
			var orderInfo = false;
			// noinspection JSUnresolvedFunction
			$.ajax({
				url: url,
				data: params,
				dataType: 'json',
				async: false,
				method: 'GET'
			}).done(
				function (response) {
					if (response.success === false) {
						AspenDiscovery.showMessage(__('Error'), response.message);
						return false;
					} else {
						if (paymentType === 'PayPal') {
							orderInfo = response.orderID;
						} else if (paymentType === 'MSB') {
							orderInfo = response.paymentRequestUrl;
						} else if (paymentType === 'Comprise') {
							orderInfo = response.paymentRequestUrl;
						} else if (paymentType === 'ProPay') {
							orderInfo = response.paymentRequestUrl;
						} else if (paymentType === 'XpressPay') {
							orderInfo = response.paymentRequestUrl;
						} else if (paymentType === 'WorldPay') {
							orderInfo = response.paymentId;
						} else if (paymentType === 'ACI') {
							orderInfo = response.paymentId;
						} else if (paymentType === 'InvoiceCloud') {
							orderInfo = response.paymentRequestUrl;
						} else if (paymentType === 'CertifiedPaymentsByDeluxe') {
							orderInfo = response.paymentRequestUrl;
						} else if (paymentType === 'PayPalPayflow') {
							orderInfo = response.paymentIframe;
						} else if (paymentType === 'Square') {
							orderInfo = response.paymentId;
						} else if (paymentType === 'Stripe') {
							orderInfo = response.paymentId;
						} else if (paymentType === 'NCR') {
							orderInfo = response.paymentRequestUrl;
						} else if (paymentType === 'SnapPay') {
							orderInfo = response;
						} else if (paymentType === 'HeyCentric') {
							orderInfo = response.paymentRequestUrl;
						} else if (paymentType === 'Pay360') {
							orderInfo = response.paymentRequestUrl;
						}
					}
				}
			).fail(AspenDiscovery.ajaxFail);
			return orderInfo;
		},

		createMSBOrder: function (finesFormId, transactionType) {
			var url = this.createGenericOrder(finesFormId, 'MSB', transactionType, null);
			if (url === false) {
				// Do nothing; there was an error that should be displayed
			} else {
				window.location.href = url;
			}
		},

		createPayPalOrder: function (finesFormId, transactionType) {
			return this.createGenericOrder(finesFormId, 'PayPal', transactionType, null);
		},

		createWorldPayOrder: function (finesFormId, transactionType) {
			return this.createGenericOrder(finesFormId, 'WorldPay', transactionType, null);
		},

		createCompriseOrder: function (finesFormId, transactionType) {
			var url = this.createGenericOrder(finesFormId, 'Comprise', transactionType, null);
			if (url === false) {
				// Do nothing; there was an error that should be displayed
			} else {
				window.location.href = url;
			}
		},

		createNCROrder: function (finesFormId, transactionType) {
			var url = this.createGenericOrder(finesFormId, 'NCR', transactionType, null);
			if (url === false) {
				// Do nothing; there was an error that should be displayed
			} else {
				window.location.href = url;
			}
		},

		createSnapPayOrder: function (finesFormId, transactionType) {
			var response = this.createGenericOrder(finesFormId, 'SnapPay', transactionType, null);
			if (response === false) {
				// Do nothing; there was an error that should be displayed
			} else {
				var url = response.paymentRequestUrl;
				var formData = response.postParams;
				var form = '';
				$.each(formData, function (key, value) {
					form += '<input type="hidden" name="' + key + '" value="' + value + '">';
				});
				var $form = $('<form action="' + url + '" method="POST">' + form + '</form>');
				$form.appendTo(document.body);
				$form[0].submit();
			}
		},

		createProPayOrder: function (finesFormId, transactionType) {
			var url = this.createGenericOrder(finesFormId, 'ProPay', transactionType, null);
			if (url === false) {
				// Do nothing; there was an error that should be displayed
			} else {
				window.location.href = url;
			}
		},

		createXpressPayOrder: function (finesFormId, transactionType) {
			var url = this.createGenericOrder(finesFormId, 'XpressPay', transactionType, null);
			if (url === false) {
				// Do nothing; there was an error that should be displayed
			} else {
				window.location.href = url;
				$(".ils-available-holds-placeholder").html(summary.numAvailableHolds);
				$(".ils-available-holds").show();
			}
		},

		createACIOrder: function (finesFormId, transactionType, token) {
			return this.createGenericOrder(finesFormId, 'ACI', transactionType, token)
		},

		completeACIOrder: function (fundingToken, patronId, transactionType, paymentId, accessToken, billerAccountId) {
			var url = Globals.path + "/MyAccount/AJAX";
			var params = {
				method: "completeACIOrder",
				patronId: patronId,
				paymentId: paymentId,
				accessToken: accessToken,
				fundingToken: fundingToken,
				type: transactionType,
				billerAccountId: billerAccountId
			};
			// noinspection JSUnresolvedFunction
			$.getJSON(url, params, function (data) {
				if (data.success) {
					if (data.isDonation) {
						window.location.href = Globals.path + '/Donations/DonationCompleted?id=' + data.paymentId;
					} else {
						AspenDiscovery.showMessage(__('Thank you'), __('Your payment was processed successfully, thank you'), false, true);
					}
				} else {
					if (data.isDonation) {
						window.location.href = Globals.path + '/Donations/DonationCancelled?id=' + data.paymentId;
					} else {
						var message;
						if (data.message) {
							message = data.message;
						} else {
							message = 'Unable to process your payment, please visit the library with your receipt';
						}
						AspenDiscovery.showMessage(__('Error'), message, false);
					}
				}
			}).fail(AspenDiscovery.ajaxFail);
		},
		handleACIError: function (error) {
			AspenDiscovery.showMessage(__('Error'), __('There was an error completing your payment. ') + error, false);
		},
		createInvoiceCloudOrder: function (finesFormId, transactionType) {
			var url = this.createGenericOrder(finesFormId, 'InvoiceCloud', transactionType, null);
			if (url === false) {
				// Do nothing; there was an error that should be displayed
			} else {
				window.location.href = url;
			}
		},

		createCertifiedPaymentsByDeluxeOrder: function (finesFormId, transactionType, remittanceId) {
			var url = this.createGenericOrder(finesFormId, 'CertifiedPaymentsByDeluxe', transactionType, remittanceId);
			if (url === false) {
				// Do nothing; there was an error that should be displayed
			} else {
				window.location.href = url;
			}
		},

		createSquareOrder: function (finesFormId, transactionType, token) {
			return this.createGenericOrder(finesFormId, 'Square', transactionType, token);
		},

		createStripeOrder: function (finesFormId, transactionType) {
			return this.createGenericOrder(finesFormId, 'Stripe', transactionType);
		},

		createPayPalPayflowOrder: function (userId, transactionType) {
			var result = this.createGenericOrder('#fines' + userId, 'PayPalPayflow', transactionType);
			if (result === false) {
				// Do nothing; there was an error that should be displayed
			} else {
				$("#myModalLabel").html(__('Pay with PayPal'));
				$(".modal-body").html(result);
				$('.modal-buttons').html('');
				$('.modal-dialog').addClass('paymentModal');
				$("#modalDialog").modal('show');
				$("#modalDialog").on('hide.bs.modal', function () {
					location.reload();
				})
			}
		},

		completePayPalOrder: function (orderId, patronId, transactionType) {
			var url = Globals.path + "/MyAccount/AJAX";
			var params = {
				method: "completePayPalOrder",
				patronId: patronId,
				orderId: orderId,
				type: transactionType
			};
			// noinspection JSUnresolvedFunction
			$.getJSON(url, params, function (data) {
				if (data.success) {
					if (data.isDonation) {
						window.location.href = Globals.path + '/Donations/DonationCompleted?id=' + data.paymentId;
					} else {
						AspenDiscovery.showMessage(__('Thank you'), data.message, false, true);
					}
				} else {
					if (data.isDonation) {
						window.location.href = Globals.path + '/Donations/DonationCancelled?id=' + data.paymentId;
					} else {
						var message;
						if (data.message) {
							message = data.message;
						} else {
							message = 'Unable to process your payment, please visit the library with your receipt';
						}
						AspenDiscovery.showMessage(__('Error'), message, false);
					}
				}
			}).fail(AspenDiscovery.ajaxFail);
		},
		handlePayPalError: function (error) {
			// Wait and check if a message is already open before showing PayPal popup errors.
			setTimeout(function() {
				if (!$("#modalDialog").hasClass("in")) {
					AspenDiscovery.showMessage(__('Error'), __('There was an error completing your payment. ') + error, true);
				}
			}, 300, error);
		},
		cancelPayPalError: function () {
			AspenDiscovery.showMessage(__('Payment cancelled'), __('Your payment has successfully been cancelled.'), true);
		},

		completeSquareOrder: function (patronId, transactionType, token) {
			var url = Globals.path + "/MyAccount/AJAX";
			var params = {
				method: "completeSquareOrder",
				patronId: patronId,
				type: transactionType,
				token: token,
			};
			// noinspection JSUnresolvedFunction
			$.getJSON(url, params, function (data) {
				if (data.success) {
					let buttons = '';
					// noinspection JSUnresolvedReference
					if (data.receiptUrl) {
						const safeReceiptUrl = encodeURI(data.receiptUrl);
						buttons = '<a href="' + safeReceiptUrl + '" target="_blank" rel="noopener noreferrer" class="btn btn-primary">' +
							'<i class="fas fa-receipt"></i> View Receipt</a>';
					}
					AspenDiscovery.showMessageWithButtons(__('Thank You'), data.message, buttons, true);
				} else {
					if (data.isDonation) {
						window.location.href = Globals.path + '/Donations/DonationCancelled?id=' + data.paymentId;
					} else {
						var message;
						if (data.message) {
							message = data.message;
						} else {
							message = 'Unable to process your payment, please visit the library with your receipt';
						}
						AspenDiscovery.showMessage(__('Error'), message, false);
					}
				}
			}).fail(AspenDiscovery.ajaxFail);
		},

		completeStripeOrder: function (patronId, transactionType, paymentId, paymentMethodId) {
			const url = Globals.path + "/MyAccount/AJAX";
			const params = {
				method: "completeStripeOrder",
				paymentId: paymentId,
				paymentMethodId: paymentMethodId,
				patronId: patronId,
				type: transactionType,
			};
			// noinspection JSUnresolvedFunction
			$.getJSON(url, params, function (data) {
				if (data.success) {
					const cardButton = document.getElementById('process-stripe-payment');
					if (cardButton) {
						cardButton.disabled = true;
						cardButton.innerHTML = "Payment Submitted";
					}
					// noinspection JSUnresolvedReference
					if (data.isDonation) {
						window.location.href = Globals.path + '/Donations/DonationCompleted?id=' + data.paymentId;
					} else {
						let buttons = '';
						// noinspection JSUnresolvedReference
						if (data.receiptUrl) {
							const safeReceiptUrl = encodeURI(data.receiptUrl);
							buttons = '<a href="' + safeReceiptUrl + '" target="_blank" rel="noopener noreferrer" class="btn btn-primary">' +
								'<i class="fas fa-receipt"></i> View Receipt</a>';
						}
						AspenDiscovery.showMessageWithButtons(__('Thank You'), data.message, buttons, true);
					}
				} else {
					// noinspection JSUnresolvedReference
					if (data.isDonation) {
						window.location.href = Globals.path + '/Donations/DonationCancelled?id=' + data.paymentId;
					} else {
						let message;
						if (data.message) {
							message = data.message;
						} else {
							message = 'Unable to process your payment, please visit the library with your receipt';
						}
						AspenDiscovery.showMessage(__('Error'), message, false);
						const cardButton = document.getElementById('process-stripe-payment');
						if (cardButton) {
							cardButton.disabled = false;
							cardButton.innerHTML = data.submitPaymentText;
						}
					}
				}
			}).fail(function () {
				const cardButton = document.getElementById('process-stripe-payment');
				AspenDiscovery.ajaxFail();
				cardButton.disabled = false;
			})
		},

		createHeyCentricOrder: function (finesFormId, transactionType) {
			const url = this.createGenericOrder(finesFormId, 'HeyCentric', transactionType, null);
			if (!url) {
				// Do nothing; there was an error that should be displayed
			} else {
				window.location.href = url;
			}
		},

		createPay360Order: function (finesFormId, transactionType) {
			const url = this.createGenericOrder(finesFormId, 'Pay360', transactionType, null);
			if (!url) {
				// Do nothing; there was an error that should be displayed
			} else {
				window.location.href = url;
			}
		},

		updateFineTotal: function (finesFormId, userId, paymentType) {
			var totalFineAmt = 0;
			var totalOutstandingAmt = 0;
			var outstandingGrandTotalAmt = 0;
			$(finesFormId + " .selectedFine:checked").each(
				function () {
					if (paymentType === "1") {
						totalFineAmt += $(this).data('fine_amt') * 1;
						totalOutstandingAmt += $(this).data('outstanding_amt') * 1;
						outstandingGrandTotalAmt += $(this).data('outstanding_amt') * 1;
					} else {
						var fineId = $(this).data('fine_id');
						var fineAmountInput = $("#amountToPay" + fineId);
						var outstandingAmount = $(this).data('outstanding_amt');
						outstandingAmount = parseFloat(outstandingAmount);
						var fineAmountFloat = parseFloat(fineAmountInput.val());
						if (fineAmountFloat > outstandingAmount) {
							// don't update the total to be paid if the user provided value is higher than the outstanding amount
							$("#overPayWarning" + fineId).show();
						} else {
							$("#overPayWarning" + fineId).hide();
							totalFineAmt += fineAmountInput.val() * 1;
							totalOutstandingAmt += fineAmountInput.val() * 1;
							outstandingGrandTotalAmt += fineAmountInput.val() * 1;
						}
					}
				}
			);

			var convenienceFeeElement = $(finesFormId + " [id^='convenienceFee']").get(0);
			if (convenienceFeeElement) {
				var feeAmt = convenienceFeeElement.getAttribute('data-fee_amt');
				outstandingGrandTotalAmt += feeAmt * 1;
			}

			AspenDiscovery.formatCurrency(totalFineAmt, $('#formattedTotal' + userId));
			AspenDiscovery.formatCurrency(totalOutstandingAmt, $('#formattedOutstandingTotal' + userId));
			AspenDiscovery.formatCurrency(outstandingGrandTotalAmt, $('#outstandingGrandTotal' + userId));
		},
		dismissPlacard: function (patronId, placardId) {
			var url = Globals.path + "/MyAccount/AJAX";
			var params = {
				method: "dismissPlacard",
				placardId: placardId,
				patronId: patronId
			};
			// noinspection JSUnresolvedFunction
			$.getJSON(url, params, function (data) {
				if (data.success) {
					$("#placard" + placardId).hide();
				} else {
					AspenDiscovery.showMessage(__('Error'), data.message, false);
				}
			}).fail(AspenDiscovery.ajaxFail);
			return false;
		},
		dismissBrowseCategory: function (patronId, browseCategoryId) {
			var url = Globals.path + "/MyAccount/AJAX";
			var params = {
				method: "dismissBrowseCategory",
				browseCategoryId: browseCategoryId || AspenDiscovery.Browse.curCategory,
				patronId: patronId
			};
			// noinspection JSUnresolvedFunction
			$.getJSON(url, params, function (data) {
				if (data.success) {
					window.location = window.location.href.split("?")[0];
				} else {
					AspenDiscovery.showMessage(__('Error'), data.message, false, true);
				}
			}).fail(AspenDiscovery.ajaxFail);
			return false;
		},
		showHiddenBrowseCategories: function (patronId) {
			if (Globals.loggedIn) {
				AspenDiscovery.loadingMessage();
				var url = Globals.path + "/MyAccount/AJAX";
				var params = {
					method: "getHiddenBrowseCategories",
					patronId: patronId
				};

				// noinspection JSUnresolvedFunction
				$.getJSON(url, params, function (data) {
					AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
				}).fail(AspenDiscovery.ajaxFail);
			}
			return false;
		},
		showBrowseCategory: function () {
			if (Globals.loggedIn) {
				var selectedCategories = AspenDiscovery.getSelectedBrowseCategories();
				var patronId = $("#updateBrowseCategories input[name=patronId]").val();
				if (selectedCategories) {
					$.getJSON(Globals.path + '/MyAccount/AJAX?method=showBrowseCategory&patronId=' + patronId + '&' + selectedCategories, function () {
						location.reload();
					});
				}
			} else {
				this.ajaxLogin(null, this.showBrowseCategory, true);
			}
			return false
		},
		updateAutoRenewal: function (patronId) {
			var url = Globals.path + "/MyAccount/AJAX";
			var params = {
				method: "updateAutoRenewal",
				allowAutoRenewal: $('#allowAutoRenewal').prop("checked"),
				patronId: patronId
			};
			// noinspection JSUnresolvedFunction
			$.getJSON(url, params, function (data) {
				if (data.success) {
					AspenDiscovery.showMessage(__('Success'), data.message, true);
				} else {
					AspenDiscovery.showMessage(__('Error'), data.message, false);
				}
			}).fail(AspenDiscovery.ajaxFail);
			return false;
		},
		updateSelfRegistrationFields: function () {
			var cardTypeSelect = $('#cardTypeSelect');
			if (cardTypeSelect) {
				var selectedValue = $('#cardTypeSelect option:selected').val();
				if (selectedValue === 'adult') {
					$('#propertyRowparentName').hide();
					$('#propertyRowparentname').hide();
					$('#propertyRowcareof').hide();
					$('#propertyRowcare_of').hide();
					$('#propertyRowguardian').hide();
				} else {
					$('#propertyRowparentName').show();
					$('#propertyRowparentname').show();
					$('#propertyRowcareof').show();
					$('#propertyRowcare_of').show();
					$('#propertyRowguardian').show();
				}
			}
			var smsNotices = $("#smsNotices");
			if (smsNotices) {
				if (smsNotices.prop("checked")) {
					$('#propertyRowcellPhone').show();
				} else {
					$('#propertyRowcellPhone').hide();
				}
			}
		},

		selfRegistrationTermsModal: function (termsId) {
			var url = Globals.path + "/MyAccount/AJAX";
			var params = {
				'method': 'getTermsModalContent',
				termsId: termsId
			};
			// noinspection JSUnresolvedFunction
			$.getJSON(url, params, function (data) {
				AspenDiscovery.showMessageWithButtons(data.title, data.message, data.modalButtons);
			}).fail(AspenDiscovery.ajaxFail);
			return false;
		},

		selfRegistrationAgreeToTOS: function () {
			$("#tosCheckbox").prop("checked", true);
			$("div.form-group button[value='Register']").prop("disabled", false);
			AspenDiscovery.closeLightbox();
			return false;
		},

		saveEvent: function (trigger, source, id, vendor) {
			if (Globals.loggedIn) {
				var url = Globals.path + "/MyAccount/AJAX";
				var params = {
					'method': 'saveEvent',
					sourceId: id,
					source: source,
					vendor: vendor
				};
				// noinspection JSUnresolvedFunction
				$.getJSON(url, params, function (data) {
					if (data.success) {
						if (data.regRequired) {
							AspenDiscovery.showMessageWithButtons(data.title, data.message, data.buttons);
						} else {
							AspenDiscovery.showMessage(data.title, data.message);
						}
					} else {
						AspenDiscovery.showMessage(__('Error'), data.message);
					}
				}).fail(AspenDiscovery.ajaxFail);
			} else {
				AspenDiscovery.Account.ajaxLogin(null, function () {
					return AspenDiscovery.Account.saveEvent(trigger, source, id, vendor);
				}, false);
			}
			return false;
		},

		regInfoModal: function (trigger, source, id, vendor, regLink) {
			var url = Globals.path + "/MyAccount/AJAX";
			var params = {
				'method': 'eventRegistrationModal',
				sourceId: id,
				source: source,
				regLink: regLink,
				vendor: vendor
			};
			// noinspection JSUnresolvedFunction
			$.getJSON(url, params, function (data) {
				if (data.success) {
					AspenDiscovery.showMessageWithButtons(data.title, data.body, data.buttons, false);
				} else {
					AspenDiscovery.showMessage(__('Error'), data.message);
				}
			}).fail(AspenDiscovery.ajaxFail);
			return false;
		},

		toggleManageEvent: function (eventSourceId) {
			let savedEventDetailsModalWrapper = document.getElementById(`aspen-events-registration-button-${eventSourceId}-wrapper`)
			savedEventDetailsModalWrapper.hidden = !savedEventDetailsModalWrapper.hidden;
		},

		toggleUserEventRegistration: function (eventSourceId) {
			if (!Globals.loggedIn) {
				return;
			}

			const userSelector = document.getElementById(`eventUserSelector-${eventSourceId}`);
			const userIdField = document.getElementById(`eventRegistrationUserId-${eventSourceId}`);
			const userId = userSelector ? userSelector.value : (userIdField ? userIdField.value : null);

			const informationForm = document.getElementById(`eventRegistrationForm-${eventSourceId}`);
			const registrationInformation = Object.fromEntries(new FormData(informationForm).entries());

			const url = Globals.path + "/MyAccount/AJAX";
			const params = {
				method: 'toggleUserRegistrationToEvent',
				eventSourceId,
				userId,
				...registrationInformation,
			};

			$.getJSON(url, params, function (data) {
				AspenDiscovery.showMessage(data.title, data.message, false, data.success);
			}).fail(AspenDiscovery.ajaxFail);
		},

		updateEventRegistrationUser: function (selector, eventSourceId) {
			const userIdField = document.getElementById(`eventRegistrationUserId-${eventSourceId}`);
			const userId = selector ? selector.value : (userIdField ? userIdField.value : null);

			AspenDiscovery.Account.isUserRegisteredForEvent(eventSourceId, userId).then((data) => AspenDiscovery.Account.updateEventButtonTextContent(data, eventSourceId));

			if (userIdField) {
				userIdField.value = selector.value;
			}

			const email = document.getElementById(`eventUserEmail-${eventSourceId}`);
			if (!email) {
				return;
			}
	
			const selectedOption = selector.options[selector.selectedIndex];
			email.textContent = selectedOption.dataset.email || '';

			const location = document.getElementById(`eventUserLocation-${eventSourceId}`);
			if (location) {
				location.textContent = selectedOption.dataset.location || '';
			}

			const changeLink = document.getElementById(`eventUserEmailChangeLink-${eventSourceId}`);
			if (changeLink) {
				const primaryUserId = selector.options[0].value;
				changeLink.style.display = (selector.value === primaryUserId) ? '' : 'none';
			}
		},

		updateEventButtonTextContent: function (userRegistrationData, eventSourceId) {
			const actionButton = document.getElementById(`aspen-events-toggle-registration-button-${eventSourceId}`);
			if (!actionButton) {
				return;
			}

			const positionBtnId = `aspen-events-waiting-list-position-${eventSourceId}`;
			let positionBtn = document.getElementById(positionBtnId);

			if (!userRegistrationData.success) {
				actionButton.textContent = 'Unavailable';
				actionButton.setAttribute('disabled', true);
				if (positionBtn) { positionBtn.remove(); }
				return;
			}

			const userRegistration = userRegistrationData.body;
			const inModal = document.getElementById('modalDialog')?.contains(actionButton);
			const userIdField = document.getElementById(`eventRegistrationUserId-${eventSourceId}`);
			const selectedUserId = userIdField ? userIdField.value : null;

			actionButton.className = 'btn btn-primary';
			actionButton.removeAttribute('disabled');
			actionButton.onclick = null;

			if (userRegistration.isOnWaitingList) {
				if (!positionBtn) {
					positionBtn = document.createElement('button');
					positionBtn.id = positionBtnId;
					positionBtn.className = 'btn btn-primary';
					positionBtn.setAttribute('disabled', true);
					actionButton.parentNode.insertBefore(positionBtn, actionButton);
				}
				positionBtn.textContent = userRegistration.waitingListPositionMessage;
				actionButton.className = 'btn btn-warning';
				actionButton.textContent = 'Leave Waiting List';
				actionButton.onclick = () => (AspenDiscovery.Account.leaveEventWaitingList(eventSourceId, selectedUserId));
				return;
			}

			positionBtn?.remove();

			switch (userRegistration.registrationAction) {
				case 'registered':
					actionButton.textContent = 'Unregister';
					actionButton.onclick = function() { return AspenDiscovery.Account.toggleUserEventRegistration(eventSourceId); };
					break;
				case 'joinWaitingList':
					actionButton.textContent = 'Join Waiting List';
					actionButton.onclick = inModal
						? function() { return AspenDiscovery.Account.submitJoinWaitlist(eventSourceId); }
						: function() { return AspenDiscovery.Account.joinEventWaitingList(eventSourceId); };
					break;
				case 'completeRegistration':
					actionButton.textContent = 'Complete Your Registration';
					actionButton.onclick = function() { return AspenDiscovery.Account.toggleUserEventRegistration(eventSourceId); };
					break;
				case 'eventFull':
					actionButton.textContent = 'Cannot Register - Event Full';
					actionButton.setAttribute('disabled', true);
					break;
				default:
					actionButton.textContent = 'Register';
					actionButton.onclick = function() { return AspenDiscovery.Account.toggleUserEventRegistration(eventSourceId); };
			}
		},

		isUserRegisteredForEvent: function (eventSourceId, userId) {
			const url = Globals.path + "/MyAccount/AJAX";
			const params = {
				method: 'isUserRegisteredForEvent',
				eventSourceId,
				userId
			};

			return $.getJSON(url, params).fail(AspenDiscovery.ajaxFail);
		},

		deleteSavedEvent: function (id, page, filter) {
			if (confirm(__('Are you sure you want to remove this event?'))) {
				var url = Globals.path + '/MyAccount/AJAX?method=deleteSavedEvent&id=' + id;

				$.getJSON(url, function (data) {
					if (data.result === true) {
						AspenDiscovery.showMessage(__('Success'), data.message, false);
						AspenDiscovery.Account.loadEvents(page, filter);
					} else {
						AspenDiscovery.showMessage(__('Sorry'), data.message);
					}
				});
			}
			return false;
		},

		loadEvents: function (page, filter) {
			var url = Globals.path + "/MyAccount/AJAX?method=getSavedEvents";
			if (page !== undefined) {
				url += "&page=" + page;
			} else {
				page = 1;
			}
			if (filter !== undefined) {
				url += "&eventsFilter=" + filter;
			}
			var stateObj = {
				page: 'MyEvents',
				pageNumber: page,
				readingHistoryFilter: filter
			};
			var newUrl = AspenDiscovery.buildUrl(document.location.origin + document.location.pathname, 'page', page);
			if (filter !== undefined) {
				newUrl = AspenDiscovery.buildUrl(newUrl, 'eventsFilter', filter);
			}
			if (document.location.href) {
				var label = 'My Events page '.page;
				history.pushState(stateObj, label, newUrl);
			}
			document.body.style.cursor = "wait";
			// noinspection JSUnresolvedFunction
			$.getJSON(url, function (data) {
				document.body.style.cursor = "default";
				if (data.success) {
					$("#myEventsPlaceholder").html(data.myEvents);
				} else {
					$("#myEventsPlaceholder").html(data.message);
				}
			}).fail(AspenDiscovery.ajaxFail);
			return false;
		},

		showSaveToListForm: function (trigger, source, id) {
			if (Globals.loggedIn) {
				AspenDiscovery.loadingMessage();
				var url = Globals.path + "/MyAccount/AJAX";
				var params = {
					method: "getSaveToListForm",
					sourceId: id,
					source: source
				};
				// noinspection JSUnresolvedFunction
				$.getJSON(url, params, function (data) {
					AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
				}).fail(AspenDiscovery.ajaxFail);
			} else {
				AspenDiscovery.Account.ajaxLogin(null, function () {
					return AspenDiscovery.Account.showSaveToListForm(trigger, source, id);
				}, false);
			}
			return false;
		},

		saveToList: function () {
			if (Globals.loggedIn) {
				var url = Globals.path + "/MyAccount/AJAX";
				var params = {
					'method': 'saveToList',
					'notes': $('#addToList-notes').val(),
					'listId': $('#addToList-list').val(),
					'source': $('#source').val(),
					'sourceId': $('#sourceId').val()
				};
				// noinspection JSUnresolvedFunction
				$.getJSON(url, params, function (data) {
					if (data.success) {
						AspenDiscovery.showMessage(__('Added Successfully'), data.message, 2000); // auto-close after 2 seconds.
						AspenDiscovery.Account.loadListData();
					} else {
						AspenDiscovery.showMessage(__('Error'), data.message);
					}
				}).fail(AspenDiscovery.ajaxFail);
			}
			return false;
		},
		saveToReadingHistory: function () {
			if (Globals.loggedIn) {
				var url = Globals.path + "/MyAccount/AJAX";
				var params = {
					'method': 'saveToReadingHistory',
					'month': $('#addToReadingHistory-month option:selected').val(),
					'year': $('#addToReadingHistory-year').val(),
					'source': $('#source').val(),
					'sourceId': $('#sourceId').val()
				};
				// noinspection JSUnresolvedFunction
				$.getJSON(url, params, function (data) {
					if (data.success) {
						AspenDiscovery.showMessage(__('Added Successfully'), data.message, 2000); // auto-close after 2 seconds.
						AspenDiscovery.Account.loadListData();
					} else {
						AspenDiscovery.showMessage(__('Error'), data.message);
					}
				}).fail(AspenDiscovery.ajaxFail);
			}
			return false;
		},
		deleteAllListTitles: function (id) {
			AspenDiscovery.confirm(__('Delete All Titles?'), __('Are you sure you want to delete all items from this list? The titles will be permanently deleted.'), __('Yes'), __('No'), false, "AspenDiscovery.Account.doDeleteAllListTitles(" + id + ");", "btn-danger");
			return false;
		},
		doDeleteAllListTitles: function (id) {
			var url = Globals.path + '/MyAccount/AJAX?method=deleteListItems&id=' + id;
			$('#confirmOkBtn').prop('disabled', true).addClass('disabled');
			$('#confirmOkBtn .fa-spinner').removeClass('hidden');
			$.getJSON(url, function () {
				location.reload();
			});
		},
		deleteSelectedListTitles: function (id) {
			var selectedTitles = AspenDiscovery.getSelectedTitles(false);
			if (selectedTitles) {
				AspenDiscovery.confirm(__('Delete Selected Titles?'), __('Are you sure you want to delete the selected items from this list? The titles will be permanently deleted.'), __('Yes'), __('No'), false, "AspenDiscovery.Account.doDeleteSelectedListTitles(" + id + ");", "btn-danger");
			}else{
				AspenDiscovery.confirm(__('Delete Selected Titles?'), __('No titles are selected, would you like to delete all titles on this page? The titles will be permanently deleted.'), __('Yes'), __('No'), false, "AspenDiscovery.selectAllTitles();AspenDiscovery.Account.doDeleteSelectedListTitles(" + id + ");", "btn-danger");
			}
			return false;
		},
		doDeleteSelectedListTitles: function(id) {
			var selectedTitles = AspenDiscovery.getSelectedTitles(false);
			$('#confirmOkBtn').prop('disabled', true).addClass('disabled');
			$('#confirmOkBtn .fa-spinner').removeClass('hidden');
			$.getJSON(Globals.path + '/MyAccount/AJAX?method=deleteListItems&id=' + id + '&' + selectedTitles, function () {
				location.reload();
			});
		},
		deleteSelectedLists() {
			const selectedLists = AspenDiscovery.getSelectedLists();
			if (selectedLists && selectedLists.length > 0) {
				const url = Globals.path + '/MyAccount/AJAX?method=getDeleteSelectedListsForm';
				$.getJSON(url, function (data) {
					const { title, modalBody, modalButtons } = data;
					AspenDiscovery.showMessageWithButtons(title, modalBody, modalButtons, false, '', false, false, true);
				});
			} else {
				AspenDiscovery.showMessage(__('No Lists Selected'), __('Please select one or more lists to delete.'));
			}
			return false;
		},
		doDeleteSelectedLists() {
			$('#confirmDeleteSelectedLists .fa-spinner').show();
			$('#confirmDeleteSelectedLists').prop('disabled', true);
			const hardDelete = $('#optOutSoftDeletionBulk').is(':checked');
			const selectedLists = AspenDiscovery.getSelectedLists();

			if (selectedLists) {
				const optOutParam = hardDelete ? '&optOutSoftDeletion=true' : '';
				$.getJSON(Globals.path + '/MyAccount/AJAX?method=deleteList&' + selectedLists + optOutParam, function (data) {
					if (data.success) {
						AspenDiscovery.showMessage(__('Successfully Deleted Selected Lists'), data.message, true, true);
					} else {
						AspenDiscovery.showMessageWithButtons(__('Failed to Delete Selected Lists'), data.message, '', false);
					}
				});
			}
		},
		getEditListForm: function (listEntryId, listId, listHasFiltersApplied) {
			var url = Globals.path + "/MyAccount/AJAX?method=getEditListForm&listEntryId=" + listEntryId + "&listId=" + listId + "&listHasFiltersApplied=" + listHasFiltersApplied;
			$.getJSON(url, function (data) {
					AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
				}
			);
			return false;
		},
		editListItem: function () {
			var url = Globals.path + '/MyAccount/AJAX?method=editListItem';
			var newData = new FormData($("#listEntryEditForm")[0]);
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
		loadRecommendations: function () {
			var url = Globals.path + "/MyAccount/AJAX",
				params = {'method': 'getSuggestionsSpotlight'};
			$.getJSON(url, params, function (data) {
				try {
					var suggestionsData = data.suggestions;
					if (suggestionsData && suggestionsData.length > 0) {
						//Create an unordered list for display
						var html = '<ul>';

						$.each(suggestionsData, function () {
							html += '<li class="carouselTitleWrapper">' + this.formattedTitle + '</li>';
						});

						html += '</ul>';

						var carouselElement = $('#recommendationsCarousel');
						carouselElement.html(html);
						var jCarousel = carouselElement.jcarousel({wrap: null});

						// Reload carousel
						jCarousel.jcarousel('reload');
					} else {
						$('#recommendedForYouInfo').hide();
					}
				} catch (e) {
					alert(__('error loading recommendations: ') + e);
				}
			});
		},
		getDonationValuesForDisplay: function () {
			if ($("input[name='customAmount']").val()) {
				var amount = $("input[name='customAmount']").val();
				$('#thisDonation').show();
				document.getElementById("thisDonationValue").innerHTML = amount
			} else if ($("input[name='predefinedAmount']:checked").val()) {
				var amount = $("input[name='predefinedAmount']:checked").val();
				$('#thisDonation').show();
				document.getElementById("thisDonationValue").innerHTML = amount
			} else {
				$('#thisDonation').hide();
			}
		},
		show2FAEnrollment: function (mandatoryEnroll, method) {
			if (Globals.loggedIn || mandatoryEnroll) {
				AspenDiscovery.loadingMessage();
				$.getJSON(Globals.path + "/MyAccount/AJAX?method=get2FAEnrollment&step=register&mandatoryEnrollment=" + mandatoryEnroll + "&useMethod=" + method, function (data) {
					if (data.success) {
						AspenDiscovery.showMessageWithButtons(data.title, data.body, data.buttons, false, '/MyAccount/Logout')
					} else {
						AspenDiscovery.showMessage(data.title, data.message);
					}
				});
			} else {
				AspenDiscovery.Account.ajaxLogin(null, function () {
					return AspenDiscovery.Account.show2FAEnrollmentVerify(mandatoryEnroll, method);
				}, false);
			}
			return false;
		},
		show2FAEnrollmentVerify: function (mandatoryEnroll, method, secretId = null) {
			const secret = secretId ? secretId : '';
			if (Globals.loggedIn || mandatoryEnroll) {
				$.getJSON(Globals.path + "/MyAccount/AJAX?method=get2FAEnrollment&step=verify&mandatoryEnrollment=" + mandatoryEnroll + "&useMethod=" + method + "&secretId=" + secret, function (data) {
					if (data.success) {
						AspenDiscovery.showMessageWithButtons(data.title, data.body, data.buttons, false, '/MyAccount/Logout')
					} else {
						AspenDiscovery.showMessage(data.title, data.message);
					}
				});
			} else {
				AspenDiscovery.Account.ajaxLogin(null, function () {
					return AspenDiscovery.Account.show2FAEnrollmentVerify(mandatoryEnroll, method, secret);
				}, false);
			}
			return false;
		},
		show2FAEnrollmentBackupCodes: function (mandatoryEnroll, method, secretId) {
			const secret = secretId ? secretId : '';
			if (Globals.loggedIn || mandatoryEnroll) {
				$.getJSON(Globals.path + "/MyAccount/AJAX?method=get2FAEnrollment&step=backup&mandatoryEnrollment=" + mandatoryEnroll + "&useMethod=" + method + "&secretId=" + secret, function (data) {
					if (data.success) {
						AspenDiscovery.showMessageWithButtons(data.title, data.body, data.buttons)
					} else {
						AspenDiscovery.showMessage(data.title, data.message);
					}
				});
			} else {
				AspenDiscovery.Account.ajaxLogin(null, function () {
					return AspenDiscovery.Account.show2FAEnrollmentBackupCodes(mandatoryEnroll, method, null);
				}, false);
			}
			return false;
		},
		show2FAEnrollmentSuccess: function (mandatoryEnroll, method, secretId) {
			const secret = secretId ? secretId : '';
			if (Globals.loggedIn || mandatoryEnroll) {
				$.getJSON(Globals.path + "/MyAccount/AJAX?method=get2FAEnrollment&step=complete&mandatoryEnrollment=" + mandatoryEnroll + "&useMethod=" + method + "&secretId=" + secret, function (data) {
					if (data.success) {
						AspenDiscovery.showMessage(data.title, data.body, false, true);
					}
				});
			} else {
				AspenDiscovery.Account.ajaxLogin(null, function () {
					return AspenDiscovery.Account.show2FAEnrollmentSuccess(mandatoryEnroll, method);
				}, false);
			}
			return false;
		},
		showCancel2FA: function (method) {
			if (Globals.loggedIn) {
				AspenDiscovery.loadingMessage();
				$.getJSON(Globals.path + "/MyAccount/AJAX?method=confirmCancel2FA&type=" + method, function (data) {
					if (data.success) {
						AspenDiscovery.showMessageWithButtons(data.title, data.body, data.buttons)
					} else {
						AspenDiscovery.showMessage(data.title, data.message);
					}
				});
			} else {
				AspenDiscovery.Account.ajaxLogin(null, function () {
					return AspenDiscovery.Account.cancel2FA();
				}, false);
			}
			return false;
		},
		cancel2FA: function (method) {
			if (Globals.loggedIn) {
				AspenDiscovery.loadingMessage();
				$.getJSON(Globals.path + "/MyAccount/AJAX?method=cancel2FA&type=" + method, function (data) {
					if (data.success) {
						AspenDiscovery.showMessage(data.title, data.body, true, 2000)
					} else {
						AspenDiscovery.showMessage(data.title, data.message);
					}
				});
			} else {
				AspenDiscovery.Account.ajaxLogin(null, function () {
					return AspenDiscovery.Account.cancel2FA();
				}, false);
			}
			return false;
		},
		verify2FA: function (mandatoryEnrollment, method, secretId) {
			var code = $("#code").val();
			var loggingIn = mandatoryEnrollment ? true : false;
			var secret = secretId ? secretId : ""; // only needed during enrollment verification for TOTP
			if (Globals.loggedIn || mandatoryEnrollment) {
				$.getJSON(Globals.path + "/MyAccount/AJAX?method=verify2FA&loggingIn=" + loggingIn + "&code=" + code + "&mandatoryEnrollment=" + mandatoryEnrollment + "&useMethod=" + method + "&secretId=" + secret, function (data) {
					// update #codeVerificationFailedPlaceholder with failed verification status, otherwise move onto next step
					if (data.success === "true") {
						return AspenDiscovery.Account.show2FAEnrollmentBackupCodes(mandatoryEnrollment, method, secretId);
					}
					$("#codeVerificationFailedPlaceholder").html(data.message).show();
					return data;
				});
			} else {
				AspenDiscovery.Account.ajaxLogin(null, function () {
					return AspenDiscovery.Account.verify2FA(mandatoryEnrollment, method, null);
				}, false);
			}
			return false;
		},
		new2FACode: function (showMessage = true) {
			$.getJSON(Globals.path + "/MyAccount/AJAX?method=new2FACode", function (data) {
				// update #newCodeSentPlaceholder with sent status
				if (showMessage) {
					$("#newCodeSentPlaceholder").html(data.body).show();
					return data;
				} else {
					return true;
				}
			});
			return false;
		},
		showNewBackupCodes: function () {
			if (Globals.loggedIn) {
				AspenDiscovery.loadingMessage();
				$.getJSON(Globals.path + "/MyAccount/AJAX?method=newBackupCodes", function (data) {
					if (data.success) {
						AspenDiscovery.showMessage(data.title, data.body, false, 2000)
					}
				});
			} else {
				AspenDiscovery.Account.ajaxLogin(null, function () {
					return AspenDiscovery.Account.showNewBackupCodes();
				}, false);
			}
			return false;
		},
		show2FALogin: function () {
			if (Globals.loggedIn) {
				AspenDiscovery.loadingMessage();
				$.getJSON(Globals.path + "/MyAccount/AJAX?method=newBackupCodes", function (data) {
					if (data.success) {
						AspenDiscovery.showMessage(data.title, data.body, false, 2000)
					}
				});
			} else {
				AspenDiscovery.Account.ajaxLogin(null, function () {
					return AspenDiscovery.Account.show2FALogin();
				}, false);
			}
			return false;
		},
		verify2FALogin: function (ajaxCallback) {
			var code = $("#code").val();
			var referer = $("#referer").val();
			var name = $("#name").val();
			var myAccountAuth = $("#myAccountAuth").val();
			var authMethod = $("#authMethod").val();

			if ($("#altMethodWrapper").is(":visible")) {
				const $activeToggle = $(".alt-method-toggle.active");
				let $errorTarget;
				if ($activeToggle.length) {
					const target = $activeToggle.data("target"); // #alt-method-email|totp|backup
					const $panel = $(target);

					if (target === "#alt-method-email") {
						authMethod = "email";
						code = $panel.find("#code_email").val() || "";
					} else if (target === "#alt-method-totp") {
						authMethod = "totp";
						code = $panel.find("#code_totp").val() || "";
					} else if (target === "#alt-method-backup") {
						authMethod = "backup";
						code = $panel.find("#code_backup").val() || "";
					}

					$("#authMethod").val(authMethod);
					const $panelError = $panel.find(".codeVerificationFailedPlaceholder");
					if ($panelError.length) {
						$errorTarget = $panelError;
					}
				}
			}

			$("#codeVerificationFailedPlaceholder").html("").hide();

			$.getJSON(Globals.path + "/MyAccount/AJAX?method=verify2FA&loggingIn=true&code=" + code + "&useMethod=" + authMethod, function (data) {
				// update #codeVerificationFailedPlaceholder with failed verification status, otherwise move onto next step
				if (data.success === "true") {
					Globals.loggedIn = true;

					if (myAccountAuth === 'true') {
						window.location.href = window.location.pathname + window.location.search;
					}
					$('#loginLinkIcon').removeClass('fa-sign-in-alt').addClass('fa-user');
					$('#login-button-label').html(name);
					$('#logoutLink').show();

					if (AspenDiscovery.Account.closeModalOnAjaxSuccess) {
						AspenDiscovery.closeLightbox();
					}

					if (ajaxCallback !== undefined && typeof (ajaxCallback) === "function") {
						ajaxCallback();
					} else if (AspenDiscovery.Account.ajaxCallback !== undefined && typeof (AspenDiscovery.Account.ajaxCallback) === "function") {
						AspenDiscovery.Account.ajaxCallback();
						AspenDiscovery.Account.ajaxCallback = null;
					}
					if (multiStep !== 'true') {
						window.location.replace(referer);
					}
				}
				$("#codeVerificationFailedPlaceholder").html(data.message).show();
				return data;
			});
			return false;
		},
		checkWorldPayStatus: function (paymentId, status) {
			if (Globals.activeAction === "WorldPayCompleted" && Globals.loggedIn) {
				var params = {
					paymentId: paymentId,
					currentStatus: status
				};
				$.getJSON(Globals.path + '/MyAccount/AJAX?method=checkWorldPayOrderStatus', params, function (data) {
					if (data.success) {
						$('#successMessage').html(data.message);
						clearInterval(pollStatus);
						return true;
					}
				});
			}
			return false;
		},
		toggleKohaDigestCheckbox: function () {
			var sms1 = $('#sms1');
			var phone1 = $('#phone1');
			var email1 = $('#email1');
			var digest1 = $('#digest1');
			if (sms1.is(":checked") || phone1.is(":checked") || email1.is(":checked")) {
				digest1.prop('disabled', false);
			} else {
				digest1.prop('disabled', true);
				if (digest1.is(":checked")) {
					digest1.prop('checked', false);
				}
			}

			var sms2 = $('#sms2');
			var phone2 = $('#phone2');
			var email2 = $('#email2');
			var digest2 = $('#digest2');
			if (sms2.is(":checked") || phone2.is(":checked") || email2.is(":checked")) {
				digest2.prop('disabled', false);
			} else {
				digest2.prop('disabled', true);
				if (digest2.is(":checked")) {
					digest2.prop('checked', false);
				}
			}

			var sms4 = $('#sms4');
			var phone4 = $('#phone4');
			var email4 = $('#email4');
			var digest4 = $('#digest4');
			if (sms4.is(":checked") || phone4.is(":checked") || email4.is(":checked")) {
				digest4.prop('disabled', false);
			} else {
				digest4.prop('disabled', true);
				if (digest4.is(":checked")) {
					digest4.prop('checked', false);
				}
			}

			// only enable holds digest if koha allows
			var allowDigests4 = document.querySelector("#digest4");
			if (allowDigests4.dataset.allowdigests) {
				if (allowDigests4.dataset.allowdigests === '0') {
					digest4.prop('disabled', true);
				}
			}

			var sms9 = $('#sms9');
			var phone9 = $('#phone9');
			var email9 = $('#email9');
			var digest9 = $('#digest9');
			if (sms9.is(":checked") || phone9.is(":checked") || email9.is(":checked")) {
				digest9.prop('disabled', false);
			} else {
				digest9.prop('disabled', true);
				if (digest9.is(":checked")) {
					digest9.prop('checked', false);
				}
			}
		},
		logout: function () {
			window.location = Globals.path + '/MyAccount/Logout';
		},
		showILSMessage: function (id) {
			if (Globals.loggedIn) {
				var url = Globals.path + "/MyAccount/AJAX";
				var params = {
					method: 'getILSMessage',
					messageId: id
				};
				// noinspection JSUnresolvedFunction
				$.getJSON(url, params, function (data) {
					AspenDiscovery.showMessage(data.title, data.modalBody, false);
				}).fail(AspenDiscovery.ajaxFail);
			} else {
				AspenDiscovery.Account.ajaxLogin(null, function () {
					return AspenDiscovery.Account.showILSMessage(id);
				}, false);
			}

			return false;
		},
		markILSMessageAsRead: function (id) {
			if (Globals.loggedIn) {
				var url = Globals.path + "/MyAccount/AJAX";
				var params = {
					method: 'markILSMessageAsRead',
					messageId: id
				};
				$.getJSON(url, params, function (data) {
					window.location.href = Globals.path + "/MyAccount/Messages";
				}).fail(AspenDiscovery.ajaxFail);
			} else {
				AspenDiscovery.Account.ajaxLogin(null, function () {
					return AspenDiscovery.Account.markILSMessageAsRead(id);
				}, false);
			}
		},
		markILSMessageAsUnread: function (id) {
			if (Globals.loggedIn) {
				var url = Globals.path + "/MyAccount/AJAX";
				var params = {
					method: 'markILSMessageAsUnread',
					messageId: id
				};
				$.getJSON(url, params, function (data) {
					window.location.href = Globals.path + "/MyAccount/Messages";
				}).fail(AspenDiscovery.ajaxFail);
			} else {
				AspenDiscovery.Account.ajaxLogin(null, function () {
					return AspenDiscovery.Account.markILSMessageAsUnread(id);
				}, false);
			}
		},
		viewYearInReview: function (slideNumber) {
			if (slideNumber === undefined) {
				slideNumber = 1;
			}
			$.getJSON(Globals.path + "/MyAccount/AJAX?method=getYearInReviewSlide&slide=" + slideNumber, function (data) {
				if (data.success) {
					AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons, false, '', true, true);
				} else {
					AspenDiscovery.showMessage(data.title, data.message);
				}
			}).fail(AspenDiscovery.ajaxFail);
			return false;
		},
		generateSublocationSelect: function () {
			var locationCode = $('#pickupLocation').val();
			var selectPlaceholder = document.getElementById("sublocationSelectPlaceHolder");
			var url = Globals.path + '/MyAccount/AJAX';
			var params = {
				method: 'getSublocationsSelect',
				locationCode: locationCode,
				context: 'myPreferences'
			};
			$.getJSON(url, params, function (data) {
				if (data.success) {
					selectPlaceholder.innerHTML = data.selectHtml;
				} else {
					selectPlaceholder.innerHTML = '';
				}
			});
			return false;
		},
		generateChangeSublocationSelect: function (currentSublocation) {
			var locationCode = $('#newPickupLocation').val();
			var selectPlaceholder = document.getElementById("sublocationSelectPlaceHolder");
			var url = Globals.path + '/MyAccount/AJAX';
			var params = {
				method: 'getSublocationsSelect',
				locationCode: locationCode,
				context: 'updatePickupLocation'
			};
			selectPlaceholder.innerHTML = '';
			$.getJSON(url, params, function (data) {
				if (data.success) {
					selectPlaceholder.innerHTML = data.selectHtml
					if (currentSublocation !== undefined) {
						document.getElementById('pickupSublocation').value = currentSublocation;
					}
				}
			});
			return false;
		},
		showEmailOptInPrompt: function (campaignId, userId) {
			var url = Globals.path + "/CommunityEngagement/AJAX?method=getCampaignEmailOptInForm";
			var params = {
				campaignId: campaignId,
				userId: userId,
			}

			$.getJSON(url, params, function (data) {
				if (data.success) {
					AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons, true, '', false, false);
				} else {
					AspenDiscovery.showMessageWithButtons(data.title, data.message);
					console.error("Error fetching the email opt-in form.");
				}
			})
			.fail(function(jqXHR, textStatus, errorThrown) {
				console.error("AJAX request failed:", textStatus, errorThrown);
			})
		},
		enroll: function (campaignId, userId) {
			AspenDiscovery.Account.reloadHolds();
			AspenDiscovery.Account.reloadCheckouts();

			if (Globals.loggedIn) {
				var url = Globals.path + "/CommunityEngagement/AJAX";
				var params = {
					method: 'getCampaignEmailOptInForm',
					campaignId: campaignId,
					userId: userId
				};

				$.getJSON(url, params, function (data) {
					if(data.success) {
						AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons, true, '', false, false);
					} else {
						AspenDiscovery.showMessage(data.title, data.message)
					}
				}).fail (function (jqXHR, textStatus, errorThrown) {
					AspenDiscovery.ajaxFail(jqXHR, textStatus, errorThrown);
				});
			}

		},

		unenroll: function (campaignId, userId) {
			if (Globals.loggedIn) {
				var url = Globals.path + "/MyAccount/AJAX";
				var params = {
					method: 'unenrollCampaign',
					campaignId: campaignId,
					userId: userId,
				};
				$.getJSON(url, params, function(data) {
					if (data.success) {
						AspenDiscovery.showMessage(data.title, data.message, false, true, false, false);
					} else {
						AspenDiscovery.showMessage(data.title, data.message);
					}
				}).fail(function(jqXHR, textStatus, errorThrown) {
					AspenDiscovery.ajaxFail(jqXHR, textStatus, errorThrown);
				})
			} else {
				AspenDiscovery.Account.ajaxLogin(null, function() {
					return AspenDiscovery.Account.unenroll(campaignId, userId);
				}, false);
			}
		},
		seeCampaigns: function () {
			var url = Globals.path + "/MyAccount/AJAX?method=seeAvailableCampaigns";
			document.location.href = url;
			return false;
		},
		showSelectedEditionOptions: function () {
			var rememberHoldPromptForEdition = document.getElementById('rememberHoldPromptForEdition');
			if (rememberHoldPromptForEdition.checked) {
				$('#selectedEditionOptionsContainer').show();
			} else {
				$('#selectedEditionOptionsContainer').hide();
			}
		},
		loadListGroupData: function () {
			var groupId = $('#listGroupSelect').val();
			var url = new URL(window.location.href);
			url.searchParams.set('groupId', groupId);
			window.location.href = url.toString();
		},
		showEditListGroupParentForm: function (groupId, parentId) {
			var url = Globals.path + "/MyAccount/AJAX?method=getEditListGroupParentForm&groupId=" + groupId + "&parentId=" + parentId;
			$.getJSON(url, function (data) {
					AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
				}
			);
		},
		editListGroupParentForm: function () {
			var url = Globals.path + '/MyAccount/AJAX?method=editListGroupParent';
			var newData = new FormData($("#moveListGroupForm")[0]);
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
		showEditListGroupNameForm: function (groupId) {
			var url = Globals.path + "/MyAccount/AJAX?method=getEditListGroupNameForm&groupId=" + groupId;
			$.getJSON(url, function (data) {
					AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
				}
			);
		},
		editListGroupNameForm: function () {
			var url = Globals.path + '/MyAccount/AJAX?method=editListGroupName';
			var newData = new FormData($("#renameListGroupForm")[0]);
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
		showCreateListGroupForm: function (groupId) {
			var url = Globals.path + "/MyAccount/AJAX?method=getCreateListGroupForm&groupId=" + groupId;
			$.getJSON(url, function (data) {
					AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
				}
			);
		},
		createListGroup: function () {
			var groupName = $('#newListGroupName').val();
			var nestedGroupId = $('#newListGroupNesting').val();
			var url = Globals.path + "/MyAccount/AJAX";
			var params = {
				'method': 'createListGroup',
				title: groupName,
				nestedGroupId: nestedGroupId
			};
			// noinspection JSUnresolvedFunction
			$.getJSON(url, params, function (data) {
				if (data.success) {
					AspenDiscovery.showMessage(__('Added Successfully'), data.message, true, true);
				} else {
					AspenDiscovery.showMessage(__('Error'), data.message);
				}
			}).fail(AspenDiscovery.ajaxFail);
			return false;
		},
		showDeleteListGroupForm: function (groupId) {
			var url = Globals.path + "/MyAccount/AJAX?method=getDeleteListGroupForm&groupId=" + groupId;
			$.getJSON(url, function (data) {
					AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
				}
			);
		},
		deleteListGroup: function (groupId) {
			$('#confirmDeleteListGroup .fa-spinner').show();
			$('#confirmDeleteListGroup').prop('disabled', true);
			var url = Globals.path + "/MyAccount/AJAX?method=deleteListGroup&groupId=" + groupId;
			$.getJSON(url, function (data) {
				if (data.success) {
					window.location.href = Globals.path + "/MyAccount/Lists";
				} else {
					AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
				}
			}).fail(AspenDiscovery.ajaxFail);
			return false;
		},
		loadSearchHistory: function (type, page, limit, sort, filter) {
			const url = Globals.path + '/MyAccount/AJAX';
			const params = {
				method: 'getSearchHistory',
				type: type,
				page: page || 1,
				limit: limit || 20,
				sort: sort || 'id',
				filter: filter || ''
			};
			const placeholderId = type === 'saved' ? '#savedSearchesPlaceholder' : '#recentSearchesPlaceholder';
			const paginationId = type === 'saved' ? '#savedSearchesPagination' : '#recentSearchesPagination';
			$.getJSON(url, params)
				.done(function (data) {
					if (data.success) {
						$(placeholderId).html(data.searches);
						$(paginationId).html(data.pagination);
						AspenDiscovery.Account.loadMenuData();
					} else {
						$(placeholderId).html('<div class="alert alert-info">' + data.message + '</div>');
					}
				}).fail(AspenDiscovery.ajaxFail);
			return false;
		},
		removeCampaign: function (campaignId, userId) {
			var url = Globals.path + "/MyAccount/AJAX";
			var params = {
				method: 'removeCampaignModal',
				userId: userId,
				campaignId: campaignId,
			};
			$.getJSON(url, params, function(data) {
				if (data.success) {
					AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
				} else {
					AspenDiscovery.showMessage(data.title, data.message);
				}
			}).fail(function(jqXHR, textStatus, errorThrown) {
				console.error('AJAX Error: ', textStatus, errorThrown);
			})
		},
		removeCampaignFromUI: function(campaignId, userId) {
			var url = Globals.path + "/MyAccount/AJAX";
			var params = {
				method: 'removeCampaignFromUI',
				userId: userId,
				campaignId: campaignId,
			}
			$.getJSON(url, params, function(data) {
				if (data.success) {
					AspenDiscovery.showMessage(data.title, data.message, true, true);
				} else {
					AspenDiscovery.showMessage(data.title, data.message);
				}
			}).fail(function(jqXHR, textStatus, errorThrown) {
				console.error('AJAX Error: ', textStatus, errorThrown);
			})
		},
		toggleGroupSelectedHoldsButton: function () {
			// Ensure all holds selected are ILS holds.
			const selectedHolds = Array.from(document.querySelectorAll('.titleSelect:checked'));
			const allIlsHolds = selectedHolds.every(checkbox => checkbox.closest('.result.row')?.classList.contains('ilsHold'));
			const groupingAvailable = selectedHolds.length > 1 && allIlsHolds;

			// target both the top and bottom 'Group Selected Pending Ils Hold' buttons.
			document.querySelectorAll('.groupSelectedHoldsButton').forEach(button => button.classList.toggle('disabled', !groupingAvailable));
		},
		groupSelectedPendingHolds:  function (source, availableSort, interlibrarySort, unavailableSort) {
			let selectedHolds = [];
			let userIds = [];

			$("input[name*='select']:checked").each(function() {
				const nameAttr = $(this).attr('name');
				if (nameAttr) {
					const idMatches = nameAttr.match(/\d+/g);
					if (idMatches && idMatches.length >= 3) {
						const holdId = idMatches[2];
						const userId = idMatches[0];

						if (holdId && !selectedHolds.includes(holdId)) {
							selectedHolds.push(holdId);
						}

						if (userId && !userIds.includes(userId)) {
							userIds.push(userId);
						}
					}
				}
			});

			const url = Globals.path + "/MyAccount/AJAX?method=groupPatronHolds";
			const params = {
				source: source,
				holdIds: selectedHolds,
				availableSort: availableSort,
				interlibrarySort: interlibrarySort,
				unavailableSort: unavailableSort,
				userIds: userIds
			};

			$.getJSON(url, params, function(data) {
				if (data.success) {
					AspenDiscovery.showMessage(data.title, data.message, false, true, false, false);
					setTimeout(function() {
						window.location.reload();
					}, 1500);
				} else {
					AspenDiscovery.showMessage(data.title, data.message);
				}
			}).fail(function(jqXHR, textStatus, errorThrown) {
				AspenDiscovery.ajaxFail(jqXHR, textStatus, errorThrown);
			});
		},
		controlGroupedHolds: function () {
			const url = Globals.path + '/MyAccount/AJAX?method=getHoldGroupsModal';

			$.getJSON(url, function(response) {
				if(response) {
					AspenDiscovery.showMessageWithButtons(response.title, response.modalBody, response.modalButtons);
				} else {
					AspenDiscovery.showMessage(data.title, data.message);
				}
			}).fail(function(jqXHR, textStatus, errorThrown) {
				AspenDiscovery.ajaxFail(jqXHR, textStatus, errorThrown);
			})
		},
		deleteHoldsGroup: function(holdGroupId, visualHoldId, userId) {

			const url = Globals.path + '/MyAccount/AJAX?method=requestDeleteHoldGroupConfirmation';
			const params = {
				holdGroupId: holdGroupId,
				visualHoldId: visualHoldId,
				userId: userId
			};

			$.getJSON(url, params, function(data) {
				if (data.success) {
					AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
				} else {
					AspenDiscovery.showMessage(data.title, data.message);
				}
			}).fail(function(jqXHR, textStatus, errorThrown) {
				AspenDiscovery.ajaxFail(jqXHR, textStatus, errorThrown);
			})
		},
		requestGroupConfirmation: function() {
			const selectedHolds = [];
			const userIds = [];
			
			$("input.titleSelect:checked").each(function() {
				const nameAttr = $(this).attr('name');
				if (nameAttr) {
					const idMatches = nameAttr.match(/\d+/g);
					if (idMatches && idMatches.length >= 3) {
						const holdId = idMatches[2];
						const userId = idMatches[0];

						if (holdId && !selectedHolds.includes(holdId)) {
							selectedHolds.push(holdId);
						}

						if (userId && !userIds.includes(userId)) {
							userIds.push(userId);
						}
					}
				}
			});

			if (selectedHolds.length === 0) {
				AspenDiscovery.showMessage(__('No Holds Selected'), __('Please select at least one hold to group.'));
				return;
			}

			$.getJSON(Globals.path + "/MyAccount/AJAX?method=groupPatronHolds", {
				source: 'ils',
				holdIds: selectedHolds,
				forceGrouped: false,
				userIds: userIds
			}, function(data) {
				if (data.success) {
					AspenDiscovery.showMessage(data.title, data.message, false, true, false, false);
					setTimeout(function() { window.location.reload(); }, 1500);
				} else if (data.specialError === 'holdAlreadyGrouped') {
					AspenDiscovery.showMessageWithButtons(data.title, data.modalBody, data.modalButtons);
				} else {
					AspenDiscovery.showMessage(data.title, data.message);
				}
			}).fail(function(jqXHR, textStatus, errorThrown) {
				AspenDiscovery.ajaxFail(jqXHR, textStatus, errorThrown);
			});
		},
		forceGroupHolds: function(holdIds, userIds) {
			$.getJSON(Globals.path + "/MyAccount/AJAX?method=groupPatronHolds", {
				source: 'ils',
				holdIds: holdIds,
				forceGrouped: true, 
				userIds: userIds
			}, function(data) {
				if (data.success) {
					AspenDiscovery.showMessage(data.title, data.message, false, true, false, false);
					setTimeout(function() { window.location.reload(); }, 1500);
				} else {
					AspenDiscovery.showMessage(data.title, data.message);
				}
			}).fail(function(jqXHR, textStatus, errorThrown) {
				AspenDiscovery.ajaxFail(jqXHR, textStatus, errorThrown);
			});
		},
		confirmDeleteHoldGroup: function(holdGroupId, visualHoldId, userId) {
			const url = Globals.path + '/MyAccount/AJAX?method=deleteHoldGroup';
			const params = {
				holdGroupId: holdGroupId,
				visualHoldId: visualHoldId,
				userId: userId
			};

			$.getJSON(url, params, function(data) {
				if (data.success) {
					AspenDiscovery.showMessage(data.title, data.message);
					setTimeout(function() {
						location.reload();
					}, 1500);
				} else {
					AspenDiscovery.showMessage(data.title, data.message);
				}
			}).fail(function(jqXHR, textStatus, errorThrown) {
				AspenDiscovery.ajaxFail(jqXHR, textStatus, errorThrown);
			});
		},
		initializeHorizontalHoldFiltersSwipers: function (id) {
			var container = document.getElementById('slider-' + id);
			AspenDiscovery.initializeHorizontalSwiper(container, function (slide) {
			});
		},
		joinEventWaitingList: function (eventSourceId) {
			const userIdField = document.getElementById('eventRegistrationUserId-' + eventSourceId);
			const modalDialog = document.getElementById('modalDialog');
			if (userIdField && !(modalDialog && modalDialog.contains(userIdField))) {
				AspenDiscovery.Account._submitJoinWaitlist(eventSourceId, userIdField.value);
				return false;
			}
			const url = Globals.path + '/MyAccount/AJAX?method=getJoinWaitlistModal';
			$.getJSON(url, {sourceId: eventSourceId}, function(data) {
				if (!data.success) {
					AspenDiscovery.showMessage(data.title, data.message);
					return;
				}
				if (data.hasLinkedAccounts) {
					AspenDiscovery.showMessageWithButtons(data.title, data.body, '');
					const initialUserIdField = document.getElementById('eventRegistrationUserId-' + eventSourceId);
					if (initialUserIdField) {
						AspenDiscovery.Account.isUserRegisteredForEvent(eventSourceId, initialUserIdField.value)
							.then((regData) => AspenDiscovery.Account.updateEventButtonTextContent(regData, eventSourceId));
					}
				} else {
					AspenDiscovery.Account._submitJoinWaitlist(eventSourceId, null);
				}
			}).fail(AspenDiscovery.ajaxFail);
			return false;
		},
		submitJoinWaitlist: function (eventSourceId) {
			const selector = document.getElementById('eventUserSelector-' + eventSourceId);
			const userId = selector ? selector.value : null;
			AspenDiscovery.Account._submitJoinWaitlist(eventSourceId, userId);
		},
		_submitJoinWaitlist: function (eventSourceId, userId) {
			const url = Globals.path + '/MyAccount/AJAX?method=joinEventWaitingList';
			const params = {
				eventInstanceId: eventSourceId.replace(/aspenEvent_\d+_/, ''),
				sourceId: eventSourceId
			};
			if (userId) {
				params.userId = userId;
			}
			$.getJSON(url, params, function(data) {
				if (data.success) {
					AspenDiscovery.showMessage(data.title, data.message, false, true);
				} else {
					AspenDiscovery.showMessage(data.title, data.message);
				}
			}).fail(AspenDiscovery.ajaxFail);
		},
		leaveEventWaitingList: function (eventSourceId, userId) {
			var url = Globals.path + "/MyAccount/AJAX?method=leaveEventWaitingList";
			var params = {
				eventInstanceId: eventSourceId.replace(/aspenEvent_\d+_/, ''),
				sourceId: eventSourceId
			};
			if (userId) {
				params.userId = userId;
			} else {
				const userIdField = document.getElementById('eventRegistrationUserId-' + eventSourceId);
				const modalDialog = document.getElementById('modalDialog');
				if (userIdField && !(modalDialog && modalDialog.contains(userIdField))) {
					params.userId = userIdField.value;
				}
			}
			$.getJSON(url, params, function(data) {
				if (data.success) {
					AspenDiscovery.showMessage(data.title, data.message, true, true);
				} else {
					AspenDiscovery.showMessage(data.title, data.message);
				}
			}).fail(AspenDiscovery.ajaxFail);
			return false;
		}
	};
}(AspenDiscovery.Account || {}));