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

/**
 * Loads and inserts i18n strings into matching elements.
 */
function loadI18nStrings() {
  let els = /** @type NodeListOf<HTMLElement> */ (document.querySelectorAll("[class^='i18n_']"));

  // replace element contents by their class names
  for (let el of els) {
    const key = el.className.split(/\s/u)[0].slice(5),
      prop = ("innerHTML" in el ? "innerHTML" : "textContent");

    // get chrome.i18n placeholders, if any
    let placeholders = [];
    if (el.dataset.i18n_contents_placeholders) {
      placeholders = el.dataset.i18n_contents_placeholders.split("@@");
    }

    // placeholders could themselves be i18n locale strings
    placeholders = placeholders.map(ph => {
      if (ph.startsWith('i18n_')) {
        ph = chrome.i18n.getMessage(ph.slice(5));
      }
      return ph;
    });

    // replace contents
    el[prop] = chrome.i18n.getMessage(key, placeholders);
  }

  // also replace alt, placeholder, title and aria-label attributes
  const ATTRS = [
    'alt',
    'placeholder',
    'title',
    'aria-label',
    'aria-description',
  ];

  // get all the elements that contain one or more of these attributes
  els = /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll(
    // for example: "[placeholder^='i18n_'], [title^='i18n_']"
    "[" + ATTRS.join("^='i18n_'], [") + "^='i18n_']"));

  // for each element
  for (let el of els) {
    // for each attribute
    for (let attr_type of ATTRS) {
      // get the translation message key
      let key = el.getAttribute(attr_type);

      // if attribute exists and starts with expected prefix then
      if (!key || !key.startsWith("i18n_")) {
        continue;
      }

      // remove the i18n_ prefix
      key = key.slice(5);

      // and get chrome.i18n placeholders, if any
      // TODO multiple attributes are not supported
      let placeholders = [];
      if (el.dataset.i18n_attribute_placeholders) {
        placeholders = el.dataset.i18n_attribute_placeholders.split("@@");
      }

      // update the attribute with the result of a translation lookup by KEY
      el.setAttribute(attr_type, chrome.i18n.getMessage(key, placeholders));
    }
  }
}

// Fill in the strings as soon as possible
window.addEventListener("DOMContentLoaded", function () {
  loadI18nStrings();
}, true);
