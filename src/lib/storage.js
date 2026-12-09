/*
 * This file is part of Just the Links
 * Copyright (C) 2026 Electronic Frontier Foundation
 *
 * Just the Links is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License version 3 as
 * published by the Free Software Foundation.
 *
 * Just the Links is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with Just the Links.  If not, see <http://www.gnu.org/licenses/>.
 */

function getLocalStorage(keys, callback) {
  function _cb(store) {
    if (chrome.runtime.lastError) {
      console.error("Error reading from storage.local:",
        chrome.runtime.lastError.message);
    }
    callback(store);
  }

  try {
    chrome.storage.local.get(keys, _cb);
  } catch (ex) {
    console.error("Error reading from storage.local:", ex);
    callback(null);
  }
}

let readFromStorageWithRetrying = (function () {
  const MAX_TRIES = 5,
    WAIT_TIME = 200;

  let num_tries = 0;

  /**
   * @param {Array<String>} keys - the list of keys to get from extension storage
   * @param {Function} callback
   */
  function _tryReading(keys, callback) {
    getLocalStorage(keys, function (store) {
      if (store) {
        return callback(store);
      }

      num_tries++;
      if (num_tries >= MAX_TRIES) {
        return callback(null);
      }

      setTimeout(function () {
        _tryReading(keys, callback);
      }, WAIT_TIME);
    });
  }

  return _tryReading;
}());

/**
 * @returns {Promise<?Object>}
 */
function getStore(keys) {
  return new Promise(resolve => readFromStorageWithRetrying(keys, resolve));
}

async function saveStore(data) {
  await chrome.storage.local.set(data);
}

export default {
  getStore,
  saveStore
};
