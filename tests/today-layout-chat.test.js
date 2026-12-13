"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const styles = fs.readFileSync(path.join(root, "public/css/today-home.css"), "utf8");
const markup = fs.readFileSync(path.join(root, "public/index.html"), "utf8");
const app = fs.readFileSync(path.join(root, "public/js/app.js"), "utf8");

test("School Day shell places Today, Calendar, Homework, Daily, Chat in order with Daily 4 and Fam points on the Daily tab", () => {
  assert.match(styles, /:is\(#tab-today, #tab-personal\)\s*\{[^}]*container:\s*today\s*\/\s*inline-size/s);
  assert.match(styles, /:is\(#tab-today, #tab-personal\):not\(\.active\)\s*\{\s*display:\s*none/);
  assert.match(styles, /\.app-shell:has\(:is\(#tab-today, #tab-personal\)\.active\) \.main-content\s*\{\s*scrollbar-gutter:\s*stable/);
  const navStart = markup.indexOf('id="sd-nav"');
  const navEnd = markup.indexOf('</nav>', navStart);
  const nav = markup.slice(navStart, navEnd);
  const order = ['data-sd-tab="today"', 'data-sd-tab="calendar"', 'data-sd-tab="homework"', 'data-sd-tab="personal"', 'data-sd-tab="chat"'].map(t => nav.indexOf(t));
  assert.ok(order.every(index => index > 0) && order.every((index, i) => !i || order[i - 1] < index));
  assert.match(markup, /id="tab-today"[\s\S]*id="sd-today-root"/);
  assert.match(markup, /id="tab-personal"[\s\S]*class="fr-learning-tiles"/);
  assert.match(markup, /id="tab-personal"[\s\S]*id="today-fams-body"/);
  assert.doesNotMatch(nav, /data-sd-tab="school"/);
});

test("Daily 3 offers one mounted panel per accessible tab", () => {
  for (const key of ['news', 'quote', 'word']) {
    assert.match(markup, new RegExp(`id="daily5-tab-${key}"[^>]*role="tab"[^>]*aria-controls="daily5-panel-${key}"`));
    assert.match(markup, new RegExp(`id="daily5-panel-${key}"[^>]*role="tabpanel"[^>]*aria-labelledby="daily5-tab-${key}"`));
  }
  assert.match(styles, /:is\(#tab-today, #tab-personal\) \.daily5-panel\[hidden\]\s*\{\s*display:\s*none/);
});

test("Calendar uses the existing collapsed chat rail", () => {
  assert.match(app, /const CHAT_DOCK_MODE\s*=\s*\{[^}]*today:\s*'open',[^}]*calendar:\s*'collapsed',[^}]*notes:\s*'hidden',\s*settings:\s*'hidden'/);
  assert.match(app, /const CHAT_DOCK_MODE\s*=\s*\{[^}]*child:\s*'collapsed'/);
});
