const assert = require('node:assert/strict');
const {readFile} = require('node:fs/promises');
const {runInNewContext} = require('node:vm');
const test = require('node:test');

test('opens the original URL from the active Konpeito article', async function() {
	const source = await readFile('src/js/keypress.js', 'utf8');
	const originalUrl = 'https://example.com/original-article';
	const sentMessages = [];
	let keypressHandler;
	const window = {
		addEventListener: function(type, handler) {
			if (type === 'keypress') {
				keypressHandler = handler;
			}
		}
	};
	const document = {
		querySelector: function(selector) {
			if (selector === 'article[tabindex="-1"] h1 a[target="_blank"]') {
				return {dataset: {}, href: originalUrl};
			}
			return null;
		}
	};
	const chrome = {
		runtime: {
			sendMessage: function(message) {
				sentMessages.push(message);
			}
		},
		storage: {
			sync: {
				get: function(_key, callback) {
					callback({});
				}
			}
		}
	};

	runInNewContext(source, {chrome, console, document, top: window, window});
	assert.equal(typeof keypressHandler, 'function');

	keypressHandler({
		altKey: false,
		ctrlKey: false,
		keyCode: 59,
		target: {tagName: 'BODY'}
	});

	assert.equal(sentMessages.length, 1);
	assert.equal(sentMessages[0].url, originalUrl);
});
