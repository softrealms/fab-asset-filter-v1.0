/**
 * Background Service Worker for Fab Filter Extension
 * Minimal background script for extension lifecycle management
 */

// Handle extension install
chrome.runtime.onInstalled.addListener(() => {
  console.log('[Fab Filter] Extension installed');
  
  // Set default settings
  chrome.storage.local.get(['fabHelperHideOwned', 'fabHelperHighlightFree'], (result) => {
    if (result.fabHelperHideOwned === undefined) {
      chrome.storage.local.set({ fabHelperHideOwned: false });
    }
    if (result.fabHelperHighlightFree === undefined) {
      chrome.storage.local.set({ fabHelperHighlightFree: true });
    }
  });
});

// Handle messages from content script or popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'GET_SETTINGS') {
    chrome.storage.local.get(['fabHelperHideOwned', 'fabHelperHighlightFree'], (result) => {
      sendResponse({
        hideOwned: result.fabHelperHideOwned ?? false,
        highlightFree: result.fabHelperHighlightFree ?? true,
      });
    });
    return true; // Keep channel open for async response
  }
  
  if (message.type === 'SAVE_SETTINGS') {
    chrome.storage.local.set({
      fabHelperHideOwned: message.hideOwned,
      fabHelperHighlightFree: message.highlightFree,
    }, () => {
      sendResponse({ success: true });
    });
    return true;
  }
  
  return false;
});

console.log('[Fab Filter] Background service worker loaded');
