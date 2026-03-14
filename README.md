# canopy/storage

Type-safe localStorage and sessionStorage with cross-tab sync for Canopy applications.

## Features

- **Type-safe keys** — Define storage keys with built-in JSON encoding/decoding
- **Structured errors** — `QuotaExceeded`, `KeyNotFound`, `DecodingError`, `StorageUnavailable`
- **Cross-tab sync** — Subscribe to storage changes from other tabs via `Storage.Event`
- **Convenience modules** — `Storage.Local` and `Storage.Session` for quick access

## Installation

```
canopy install canopy/storage
```

## Quick Start

```canopy
import Storage
import Storage.Key as Key
import Storage.Local as Local
import Task

-- Define a typed key
userNameKey : Key.Key String
userNameKey =
    Key.string "user-name"

-- Store a value
saveUser : String -> Cmd msg
saveUser name =
    Local.set userNameKey name
        |> Task.attempt GotSaveResult

-- Retrieve a value
loadUser : Cmd msg
loadUser =
    Local.get userNameKey
        |> Task.attempt GotLoadResult
```

## Modules

### Storage

Core module with `StorageArea`, `Error`, and all storage operations:

- `get : StorageArea -> Key a -> Task Error a`
- `set : StorageArea -> Key a -> a -> Task Error ()`
- `getWithDefault : StorageArea -> Key a -> a -> Task Error a`
- `remove : StorageArea -> Key a -> Task Error ()`
- `clear : StorageArea -> Task Error ()`
- `keys : StorageArea -> Task Error (List String)`
- `length : StorageArea -> Task Error Int`
- `member : StorageArea -> Key a -> Task Error Bool`

### Storage.Key

Type-safe storage keys with JSON codec support:

- `string : String -> Key String`
- `int : String -> Key Int`
- `float : String -> Key Float`
- `bool : String -> Key Bool`
- `key : String -> (a -> Json.Encode.Value) -> Json.Decode.Decoder a -> Key a`

### Storage.Local / Storage.Session

Convenience wrappers that pre-select the storage area:

```canopy
Local.get userNameKey       -- uses localStorage
Session.get sessionTokenKey -- uses sessionStorage
```

### Storage.Event

Cross-tab storage change subscriptions (effect module):

```canopy
import Storage.Event exposing (onChange, onKeyChange, onAnyChange)

subscriptions : Model -> Sub Msg
subscriptions _ =
    Sub.batch
        [ Storage.Event.onChange GotStorageChange
        , Storage.Event.onKeyChange userNameKey GotUserChange
        , Storage.Event.onAnyChange StorageChanged
        ]
```

`onChange` fires for any localStorage change from other tabs. `onKeyChange` filters
to a specific key and automatically decodes typed values. `onAnyChange` provides
a simple notification without event details.

## Error Handling

```canopy
type Error
    = QuotaExceeded         -- Storage is full
    | DecodingError String  -- JSON decode failed
    | StorageUnavailable    -- Storage API not accessible
    | KeyNotFound String    -- Key does not exist
```

## Custom Keys

For complex data types, define custom keys with explicit encoder/decoder:

```canopy
type alias UserPrefs =
    { theme : String, fontSize : Int }

prefsKey : Key.Key UserPrefs
prefsKey =
    Key.key "user-prefs"
        (\p -> Json.Encode.object
            [ ( "theme", Json.Encode.string p.theme )
            , ( "fontSize", Json.Encode.int p.fontSize )
            ])
        (Json.Decode.map2 UserPrefs
            (Json.Decode.field "theme" Json.Decode.string)
            (Json.Decode.field "fontSize" Json.Decode.int))
```

## Security

### Never Store Sensitive Data in localStorage

`localStorage` and `sessionStorage` are accessible to **any JavaScript running on the page**, including third-party scripts and XSS payloads. Never store:

- Authentication tokens (JWT, session tokens, API keys)
- Personal data (SSN, credit card numbers, passwords)
- OAuth tokens or refresh tokens

### What to Use Instead

| Data Type | Recommended Storage |
|-----------|-------------------|
| Auth tokens | `HttpOnly` + `Secure` + `SameSite=Strict` cookies |
| Session IDs | `HttpOnly` cookies (server-managed sessions) |
| CSRF tokens | Meta tags or `HttpOnly` cookies |
| User preferences | `localStorage` (safe — not sensitive) |
| UI state | `sessionStorage` (safe — not sensitive) |
| Form drafts | `localStorage` (safe if no PII) |

### XSS Implications

If an attacker achieves XSS on your page, they can:

1. **Read all localStorage/sessionStorage** — `Storage.getItem()` has no access control
2. **Exfiltrate data** — Send stored values to an external server
3. **Modify stored values** — Tamper with cached data or preferences

Mitigation:
- Use strict Content Security Policy headers (see `canopy/browser` CSP.md)
- Validate and sanitize all user input
- Keep auth tokens in `HttpOnly` cookies where JavaScript cannot access them
- Consider encrypting sensitive cached data if it must be stored client-side

### Cross-Tab Considerations

`Storage.Event.onChange` fires for changes from other tabs. Be aware that:
- A compromised tab can trigger storage events in healthy tabs
- Validate data received via storage events before using it
- Don't use storage events as a trust boundary

## Notes

- `Storage.Event.onChange` only fires for changes from **other tabs/windows** — the current tab's own changes do not trigger it
- `sessionStorage` is per-tab; changes are never shared across tabs
- `Storage.Event` does **not** fire for `sessionStorage` changes
