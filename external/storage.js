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


// ============================================================================
// EVENT LISTENER (for cross-tab storage changes)
// ============================================================================


/**
 * Listen for storage events on the window object.
 * Spawns a process that listens for 'storage' events and sends
 * raw event values to the effect manager via sendToSelf.
 *
 * @canopy-type (Value -> Task x ()) -> Task Never Process.Id
 * @name listen
 */
var listen = function(sendToSelf) {
	return _Scheduler_spawn(_Scheduler_binding(function(callback) {
		function handler(event) {
			_Scheduler_rawSpawn(sendToSelf(event));
		}
		window.addEventListener('storage', handler);
		return function() { window.removeEventListener('storage', handler); };
	}));
};


/**
 * Decode a storage event into a StorageChange record.
 * Extracts key, oldValue, newValue, url from the raw event.
 *
 * @canopy-type Value -> { key : Maybe String, oldValue : Maybe String, newValue : Maybe String, url : String }
 * @name decodeStorageEvent
 */
var decodeStorageEvent = function(event) {
	return {
		key: event.key === null ? _Maybe_Nothing : _Maybe_Just(event.key),
		oldValue: event.oldValue === null ? _Maybe_Nothing : _Maybe_Just(event.oldValue),
		newValue: event.newValue === null ? _Maybe_Nothing : _Maybe_Just(event.newValue),
		url: event.url || ''
	};
};
