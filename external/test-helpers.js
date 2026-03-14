// Test helpers for Storage browser tests
//
// Imported via:
//   foreign import javascript "external/test-helpers.js" as TestHelpers


/**
 * Dispatch a synthetic StorageEvent on the window object.
 * This simulates a cross-tab localStorage change, triggering the
 * storage event listener set up by Storage.Event.onEffects.
 *
 * @canopy-type Task Never ()
 * @name dispatchStorageEvent
 */
var dispatchStorageEvent = _Scheduler_binding(function(callback) {
	try {
		var event = new StorageEvent('storage', {
			key: 'test-key',
			oldValue: 'old-val',
			newValue: 'new-val',
			url: window.location.href,
			storageArea: window.localStorage
		});
		window.dispatchEvent(event);
	} catch (e) {
		// StorageEvent constructor may not be available in all environments
		// Fall back to a generic Event
		try {
			var fallbackEvent = document.createEvent('StorageEvent');
			fallbackEvent.initStorageEvent(
				'storage', false, false,
				'test-key', 'old-val', 'new-val',
				window.location.href, window.localStorage
			);
			window.dispatchEvent(fallbackEvent);
		} catch (e2) {
			// If neither approach works, just succeed silently
		}
	}
	callback(_Scheduler_succeed(_Utils_Tuple0));
});
