// Canopy Storage FFI — Web Storage API primitives
//
// Imported in Storage modules via:
//   foreign import javascript "external/storage.js" as StorageFFI


// ============================================================================
// STORAGE AREA ACCESSORS
// ============================================================================


/**
 * Get a reference to window.localStorage.
 * Returns the localStorage object or null if unavailable.
 *
 * @canopy-type () -> StorageArea
 * @name getLocalStorage
 */
var getLocalStorage = function(_v) {
	try { return window.localStorage; }
	catch (e) { return null; }
};


/**
 * Get a reference to window.sessionStorage.
 * Returns the sessionStorage object or null if unavailable.
 *
 * @canopy-type () -> StorageArea
 * @name getSessionStorage
 */
var getSessionStorage = function(_v) {
	try { return window.sessionStorage; }
	catch (e) { return null; }
};


// ============================================================================
// CORE STORAGE OPERATIONS (return Tasks)
// ============================================================================


/**
 * Get an item from storage by key.
 * Returns a Task that succeeds with Just(string) or fails with error.
 *
 * @canopy-type StorageArea -> String -> Task Error (Maybe String)
 * @name getItem
 */
var getItem = F2(function(area, key) {
	return _Scheduler_binding(function(callback) {
		if (!area) {
			callback(_Scheduler_fail({ $: 'StorageUnavailable' }));
			return;
		}
		try {
			var result = area.getItem(key);
			if (result === null) {
				callback(_Scheduler_succeed(_Maybe_Nothing));
			} else {
				callback(_Scheduler_succeed(_Maybe_Just(result)));
			}
		} catch (e) {
			callback(_Scheduler_fail({ $: 'StorageUnavailable' }));
		}
	});
});


/**
 * Set an item in storage.
 * Returns a Task that succeeds with () or fails with QuotaExceeded/StorageUnavailable.
 *
 * @canopy-type StorageArea -> String -> String -> Task Error ()
 * @name setItem
 */
var setItem = F3(function(area, key, value) {
	return _Scheduler_binding(function(callback) {
		if (!area) {
			callback(_Scheduler_fail({ $: 'StorageUnavailable' }));
			return;
		}
		try {
			area.setItem(key, value);
			callback(_Scheduler_succeed(_Utils_Tuple0));
		} catch (e) {
			if (e.name === 'QuotaExceededError' || e.code === 22 || e.code === 1014) {
				callback(_Scheduler_fail({ $: 'QuotaExceeded' }));
			} else {
				callback(_Scheduler_fail({ $: 'StorageUnavailable' }));
			}
		}
	});
});


/**
 * Remove an item from storage.
 * Returns a Task that always succeeds (removeItem never throws).
 *
 * @canopy-type StorageArea -> String -> Task Error ()
 * @name removeItem
 */
var removeItem = F2(function(area, key) {
	return _Scheduler_binding(function(callback) {
		if (!area) {
			callback(_Scheduler_fail({ $: 'StorageUnavailable' }));
			return;
		}
		try {
			area.removeItem(key);
			callback(_Scheduler_succeed(_Utils_Tuple0));
		} catch (e) {
			callback(_Scheduler_fail({ $: 'StorageUnavailable' }));
		}
	});
});


/**
 * Clear all items from storage.
 * Returns a Task that succeeds with ().
 *
 * @canopy-type StorageArea -> Task Error ()
 * @name clear
 */
var clear = function(area) {
	return _Scheduler_binding(function(callback) {
		if (!area) {
			callback(_Scheduler_fail({ $: 'StorageUnavailable' }));
			return;
		}
		try {
			area.clear();
			callback(_Scheduler_succeed(_Utils_Tuple0));
		} catch (e) {
			callback(_Scheduler_fail({ $: 'StorageUnavailable' }));
		}
	});
};


/**
 * Get the number of items in storage.
 *
 * @canopy-type StorageArea -> Task Error Int
 * @name storageLength
 */
var storageLength = function(area) {
	return _Scheduler_binding(function(callback) {
		if (!area) {
			callback(_Scheduler_fail({ $: 'StorageUnavailable' }));
			return;
		}
		try {
			callback(_Scheduler_succeed(area.length));
		} catch (e) {
			callback(_Scheduler_fail({ $: 'StorageUnavailable' }));
		}
	});
};


/**
 * Get the key at a given index in storage.
 *
 * @canopy-type StorageArea -> Int -> Task Error (Maybe String)
 * @name keyAt
 */
var keyAt = F2(function(area, index) {
	return _Scheduler_binding(function(callback) {
		if (!area) {
			callback(_Scheduler_fail({ $: 'StorageUnavailable' }));
			return;
		}
		try {
			var result = area.key(index);
			if (result === null) {
				callback(_Scheduler_succeed(_Maybe_Nothing));
			} else {
				callback(_Scheduler_succeed(_Maybe_Just(result)));
			}
		} catch (e) {
			callback(_Scheduler_fail({ $: 'StorageUnavailable' }));
		}
	});
});


/**
 * Get all keys from storage at once using Object.keys().
 * Returns a Canopy List of strings without recursive Task chains,
 * avoiding stack overflow for large key counts.
 *
 * @canopy-type StorageArea -> Task Error (List String)
 * @name allKeys
 */
var allKeys = function(area) {
	return _Scheduler_binding(function(callback) {
		if (!area) {
			callback(_Scheduler_fail({ $: 'StorageUnavailable' }));
			return;
		}
		try {
			var arr = Object.keys(area);
			callback(_Scheduler_succeed(_List_fromArray(arr)));
		} catch (e) {
			callback(_Scheduler_fail({ $: 'StorageUnavailable' }));
		}
	});
};


// ============================================================================
// EVENT LISTENER (for cross-tab storage changes)
// ============================================================================


/**
 * Reference to the window object for event listener registration.
 *
 * @canopy-type Node
 * @name storageWindow
 */
var storageWindow = typeof window !== 'undefined'
	? window
	: { addEventListener: function(){}, removeEventListener: function(){} };


/**
 * Listen for events on a DOM node.
 * Spawns a process that listens for the named event and sends
 * raw event values to the effect manager via sendToSelf.
 * Matches the exact pattern from browser.js.
 *
 * @canopy-type a -> String -> (Json.Decode.Value -> b) -> c
 * @name on
 */
var on = F3(function(node, eventName, sendToSelf)
{
	return _Scheduler_spawn(_Scheduler_binding(function(callback)
	{
		function handler(event)	{ _Scheduler_rawSpawn(sendToSelf(event)); }
		node.addEventListener(eventName, handler, false);
		return function() { node.removeEventListener(eventName, handler); };
	}));
});


/**
 * Decode a storage event into a StorageChange record.
 * Extracts key, oldValue, newValue, url from the raw StorageEvent.
 *
 * @canopy-type Json.Decode.Decoder msg -> Json.Decode.Value -> Maybe msg
 * @name decodeStorageEvent
 */
var decodeStorageEvent = F2(function(decoder, event)
{
	var result = _Json_runHelp(decoder, event);
	return _Result_isOk(result) ? _Maybe_Just(result.a) : _Maybe_Nothing;
});
