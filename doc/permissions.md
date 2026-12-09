# Permissions

This document explains the need for each [extension permission](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/manifest.json/permissions) declared in Just the Links' [extension manifest](/src/manifest.json).

## Host permissions

Just the Links works on Google Search and Bing.

## declarativeNetRequestWithHostAccess

Just the Links modifies requests to search results pages on Google and Bing to add the querystring parameter to opt out of AI summaries, when Just the Links has host permissions to modify requests on Google or Bing.

## Storage

The storage API lets extensions store information that persists after the browser is closed. Just the Links uses it to save user settings (the state of the toggle in the popup) and things like the current extension version (used to determine if the extension was just installed or updated, so that we can show a welcome page to new users, for example).
