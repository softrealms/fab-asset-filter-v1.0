

// Configuration for detecting owned assets
const CONFIG = {
  // Selectors that indicate an asset is owned/in library
  // Only use highly specific selectors to avoid false positives
  ownedIndicatorSelectors: [
    '[data-testid="in-library"]',
    '[data-testid="owned"]',
    '[class*="SavedInLibrary"]',
    '[class*="InLibrary"]',
  ],
};

// State
let hideOwnedEnabled = false;
let highlightFreeEnabled = true;
let observer: MutationObserver | null = null;
let filterDebounceTimer: ReturnType<typeof setTimeout> | null = null;
let lastUrl = '';

// Reusable Set for tracking processed cards (avoids creating new Set each filter run)
const processedIds = new Set<string>();


/**
 * Determines if an asset card represents an owned asset.
 * 
 * SAFETY PRINCIPLE: Only hide cards we are CERTAIN are owned.
 * A false positive here means hiding an asset the user doesn't own,
 * which is the worst possible bug for this extension.
 * 
 * We rely on Fab's specific "Saved in My Library" text as the primary signal.
 */
function isOwnedAsset(card: Element): boolean {
  // Primary check: Fab's specific ownership text
  // "Saved in My Library" is the exact text Fab uses on owned asset cards
  const text = (card.textContent || '').toLowerCase();
  if (text.includes('saved in my library')) {
    return true;
  }
  
  // Secondary check: Fab's data-testid attributes (highly specific, low false-positive risk)
  if (card.querySelector('[data-testid="in-library"], [data-testid="owned"]')) {
    return true;
  }
  
  // Tertiary check: Fab's specific class names for library status
  // Only match classes that are unambiguously about ownership
  if (card.querySelector('[class*="SavedInLibrary"], [class*="InLibrary"]')) {
    return true;
  }
  
  return false;
}

/**
 * Determines if an asset card represents a free asset
 * Only checks price-related elements to avoid false positives
 */
function isFreeAsset(card: Element): boolean {
  // Check for Fab's specific free indicators via data-testid
  if (card.querySelector('[data-testid="free-badge"], [data-testid="free-price"]')) {
    return true;
  }

  // Check price-related elements for exact "free" text
  const priceSelectors = '[class*="price"], [class*="Price"], [class*="cost"], [class*="Cost"]';
  const priceElements = card.querySelectorAll(priceSelectors);
  for (let i = 0; i < priceElements.length; i++) {
    const elText = (priceElements[i].textContent || '').trim().toLowerCase();
    if (elText === 'free' || elText === 'free*' || elText.startsWith('from free')) {
      return true;
    }
  }
  
  // Check small leaf-level elements that are likely price labels
  // Only match elements with no children (true leaf nodes) or 1 child (e.g., <span><s>$9.99</s></span>)
  const candidates = card.querySelectorAll('span, div, p');
  for (let i = 0; i < candidates.length; i++) {
    const el = candidates[i];
    // Only check true leaf-level elements (no child elements or just one)
    if (el.children.length > 1) continue;
    // Skip elements with long text (descriptions, titles)
    const elText = (el.textContent || '').trim().toLowerCase();
    if (elText.length > 10) continue;
    
    if (elText === 'free' || elText === 'free*' || elText === 'from free') {
      return true;
    }
  }
  
  return false;
}

/**
 * Finds the card container for a listing link
 */
function findCardContainer(link: Element): Element | null {
  let card: Element | null = link;
  let bestCard: Element = link;
  
  for (let i = 0; i < 15 && card && card.parentElement; i++) {
    const parentEl: Element = card.parentElement;
    
    // Check if parent has multiple children with listing links
    const childrenWithLinks = parentEl.querySelectorAll(':scope > * a[href*="/listings/"]');
    if (childrenWithLinks.length > 1) {
      // Found the grid level - return current card
      return card;
    }
    
    // Keep going up - prefer larger containers
    bestCard = card;
    card = parentEl;
  }
  
  return bestCard;
}


/**
 * Applies the filter to all asset cards
 */
function applyFilter(): void {
  // First, clear ALL existing highlights to prevent ghost traces
  document.querySelectorAll('.fab-helper-free-highlight').forEach(el => {
    el.classList.remove('fab-helper-free-highlight');
  });
  
  const listingLinks = document.querySelectorAll('a[href*="/listings/"]');
  
  // Clear and reuse the Set instead of creating new one
  processedIds.clear();
  
  let totalCards = 0;
  let ownedCount = 0;
  let freeCount = 0;
  let hiddenCount = 0;
  
  // Process each link without storing card references
  for (let i = 0; i < listingLinks.length; i++) {
    const link = listingLinks[i];
    const href = link.getAttribute('href') || '';
    const match = href.match(/\/listings\/([^/?]+)/);
    const listingId = match ? match[1] : href;
    
    if (processedIds.has(listingId)) continue;
    processedIds.add(listingId);
    
    const card = findCardContainer(link);
    if (!card) continue;
    
    totalCards++;
    const htmlCard = card as HTMLElement;
    
    const isOwned = isOwnedAsset(card);
    const isFree = isFreeAsset(card);
    
    if (isOwned) ownedCount++;
    if (isFree) freeCount++;
    
    // Apply visibility
    if (hideOwnedEnabled && isOwned) {
      htmlCard.style.display = 'none';
      hiddenCount++;
    } else {
      htmlCard.style.display = '';
    }
    
    // Apply highlight to free unowned assets
    if (highlightFreeEnabled && isFree && !isOwned) {
      htmlCard.classList.add('fab-helper-free-highlight');
    } else {
      htmlCard.classList.remove('fab-helper-free-highlight');
    }
  }
  
  // Update counter
  const counter = document.getElementById('fab-helper-counter');
  if (counter) {
    counter.textContent = `Showing ${totalCards - hiddenCount} of ${totalCards} (${freeCount} free, ${ownedCount} owned)`;
  }
}


/**
 * Creates and injects the filter toggle UI
 */
function injectFilterUI(): void {
  if (document.getElementById('fab-helper-container')) return;
  
  const container = document.createElement('div');
  container.id = 'fab-helper-container';
  container.innerHTML = `
    <div id="fab-helper-panel">
      <div class="fab-helper-header" id="fab-helper-drag-handle">
        <span class="fab-helper-title"><img src="${chrome.runtime.getURL('icons/icon16.png')}" alt="" width="16" height="16" style="vertical-align: middle; margin-right: 4px;">Fab Filter</span>
        <button id="fab-helper-minimize" class="fab-helper-btn-icon">−</button>
      </div>
      <div id="fab-helper-content">
        <label class="fab-helper-toggle">
          <input type="checkbox" id="fab-helper-hide-owned" ${hideOwnedEnabled ? 'checked' : ''}>
          <span>Hide Owned Assets</span>
        </label>
        <label class="fab-helper-toggle">
          <input type="checkbox" id="fab-helper-highlight-free" ${highlightFreeEnabled ? 'checked' : ''}>
          <span>Highlight Unclaimed Free</span>
        </label>
        <div id="fab-helper-counter" class="fab-helper-counter">Scanning...</div>
        <button id="fab-helper-refresh" class="fab-helper-btn">🔄 Refresh</button>
      </div>
    </div>
  `;
  
  document.body.appendChild(container);
  
  // Make panel draggable
  makeDraggable(container);
  
  const hideOwnedCheckbox = document.getElementById('fab-helper-hide-owned') as HTMLInputElement;
  const highlightFreeCheckbox = document.getElementById('fab-helper-highlight-free') as HTMLInputElement;
  const refreshBtn = document.getElementById('fab-helper-refresh');
  const minimizeBtn = document.getElementById('fab-helper-minimize');
  const content = document.getElementById('fab-helper-content');
  
  hideOwnedCheckbox?.addEventListener('change', (e) => {
    hideOwnedEnabled = (e.target as HTMLInputElement).checked;
    saveSettings();
    applyFilter();
  });
  
  highlightFreeCheckbox?.addEventListener('change', (e) => {
    highlightFreeEnabled = (e.target as HTMLInputElement).checked;
    saveSettings();
    applyFilter();
  });
  
  refreshBtn?.addEventListener('click', () => applyFilter());
  
  minimizeBtn?.addEventListener('click', () => {
    const isMinimized = content?.classList.toggle('fab-helper-minimized');
    if (minimizeBtn) minimizeBtn.textContent = isMinimized ? '+' : '−';
  });
}

/**
 * Makes the panel draggable by its header
 */
function makeDraggable(container: HTMLElement): void {
  const handle = document.getElementById('fab-helper-drag-handle');
  if (!handle) return;
  
  let isDragging = false;
  let offsetX = 0;
  let offsetY = 0;
  
  handle.style.cursor = 'grab';
  
  handle.addEventListener('mousedown', (e) => {
    // Don't drag if clicking minimize button
    if ((e.target as HTMLElement).id === 'fab-helper-minimize') return;
    
    isDragging = true;
    handle.style.cursor = 'grabbing';
    
    const rect = container.getBoundingClientRect();
    offsetX = e.clientX - rect.left;
    offsetY = e.clientY - rect.top;
    
    e.preventDefault();
  });
  
  document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    
    const x = e.clientX - offsetX;
    const y = e.clientY - offsetY;
    
    // Keep within viewport
    const maxX = window.innerWidth - container.offsetWidth;
    const maxY = window.innerHeight - container.offsetHeight;
    
    container.style.left = Math.max(0, Math.min(x, maxX)) + 'px';
    container.style.top = Math.max(0, Math.min(y, maxY)) + 'px';
    container.style.right = 'auto';
  });
  
  document.addEventListener('mouseup', () => {
    if (isDragging) {
      isDragging = false;
      handle.style.cursor = 'grab';
      // Save position
      savePanelPosition(container);
    }
  });
  
  // Load saved position
  loadPanelPosition(container);
}

/**
 * Saves panel position to storage
 */
function savePanelPosition(container: HTMLElement): void {
  if (typeof chrome !== 'undefined' && chrome.storage) {
    chrome.storage.local.set({
      fabHelperPanelX: container.style.left,
      fabHelperPanelY: container.style.top,
    });
  }
}

/**
 * Loads panel position from storage
 */
function loadPanelPosition(container: HTMLElement): void {
  if (typeof chrome !== 'undefined' && chrome.storage) {
    chrome.storage.local.get(['fabHelperPanelX', 'fabHelperPanelY'], (result) => {
      if (result.fabHelperPanelX && result.fabHelperPanelY) {
        container.style.left = result.fabHelperPanelX;
        container.style.top = result.fabHelperPanelY;
        container.style.right = 'auto';
      }
    });
  }
}


/**
 * Injects the CSS styles for the filter UI and highlights
 */
function injectStyles(): void {
  if (document.getElementById('fab-helper-styles')) return;
  
  const styles = document.createElement('style');
  styles.id = 'fab-helper-styles';
  styles.textContent = `
    #fab-helper-container {
      position: fixed;
      top: 80px;
      right: 20px;
      z-index: 10000;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    
    #fab-helper-panel {
      background: #1a1a2e;
      border: 1px solid #4a4a6a;
      border-radius: 12px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
      min-width: 220px;
      overflow: hidden;
    }
    
    .fab-helper-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px 14px;
      background: #252542;
      border-bottom: 1px solid #4a4a6a;
    }
    
    .fab-helper-title {
      font-weight: 600;
      font-size: 14px;
      color: #fff;
    }
    
    .fab-helper-btn-icon {
      background: none;
      border: none;
      color: #888;
      font-size: 18px;
      cursor: pointer;
      padding: 0 4px;
      line-height: 1;
    }
    
    .fab-helper-btn-icon:hover { color: #fff; }
    
    #fab-helper-content {
      padding: 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    
    #fab-helper-content.fab-helper-minimized { display: none; }
    
    .fab-helper-toggle {
      display: flex;
      align-items: center;
      gap: 8px;
      color: #ddd;
      font-size: 13px;
      cursor: pointer;
    }
    
    .fab-helper-toggle input {
      width: 16px;
      height: 16px;
      cursor: pointer;
    }
    
    .fab-helper-counter {
      font-size: 11px;
      color: #888;
      padding: 6px 0;
      border-top: 1px solid #333;
      margin-top: 4px;
    }
    
    .fab-helper-btn {
      background: #4a4a6a;
      border: none;
      color: #fff;
      padding: 8px 12px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 12px;
      transition: background 0.2s;
    }
    
    .fab-helper-btn:hover { background: #5a5a7a; }
    
    .fab-helper-free-highlight {
      position: relative;
      box-shadow: inset 0 0 0 3px #22c55e !important;
      border-radius: 8px;
    }
  `;
  
  document.head.appendChild(styles);
}


/**
 * Saves settings to chrome.storage
 */
function saveSettings(): void {
  if (typeof chrome !== 'undefined' && chrome.storage) {
    chrome.storage.local.set({
      fabHelperHideOwned: hideOwnedEnabled,
      fabHelperHighlightFree: highlightFreeEnabled,
    });
  }
}

/**
 * Loads settings from chrome.storage
 */
async function loadSettings(): Promise<void> {
  if (typeof chrome !== 'undefined' && chrome.storage) {
    return new Promise((resolve) => {
      chrome.storage.local.get(['fabHelperHideOwned', 'fabHelperHighlightFree'], (result) => {
        if (result.fabHelperHideOwned !== undefined) {
          hideOwnedEnabled = result.fabHelperHideOwned;
        }
        if (result.fabHelperHighlightFree !== undefined) {
          highlightFreeEnabled = result.fabHelperHighlightFree;
        }
        resolve();
      });
    });
  }
}

/**
 * Debounced version of applyFilter to prevent rapid-fire calls
 * from MutationObserver during infinite scroll
 */
function scheduleFilterUpdate(): void {
  if (filterDebounceTimer) {
    clearTimeout(filterDebounceTimer);
  }
  filterDebounceTimer = setTimeout(() => {
    filterDebounceTimer = null;
    applyFilter();
  }, 200);
}

/**
 * Sets up a MutationObserver to handle dynamically loaded content
 */
function setupObserver(): void {
  if (observer) observer.disconnect();
  
  observer = new MutationObserver((mutations) => {
    let shouldReapply = false;
    
    for (const mutation of mutations) {
      if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
        for (let i = 0; i < mutation.addedNodes.length; i++) {
          const node = mutation.addedNodes[i];
          if (node instanceof Element) {
            // Check if the added node contains listing links (asset cards)
            if (node.querySelector('a[href*="/listings/"]') || 
                (node instanceof HTMLAnchorElement && (node.href || '').includes('/listings/'))) {
              shouldReapply = true;
              break;
            }
          }
        }
      }
      if (shouldReapply) break;
    }
    
    if (shouldReapply) {
      // Don't waste CPU filtering on pages where the panel is hidden
      if (!shouldSkipPage()) {
        scheduleFilterUpdate();
      }
    }
  });
  
  observer.observe(document.body, { childList: true, subtree: true });
}

/**
 * Checks if the current page should be skipped by the filter.
 * - Single listing detail pages (fab.com/listings/some-asset-slug) — no grid to filter
 * - Library pages (fab.com/library/*) — all assets are owned, nothing to filter
 */
function shouldSkipPage(): boolean {
  const path = window.location.pathname;
  // Single listing page: /listings/something
  if (/^\/listings\/[^/]+/.test(path)) return true;
  // Library page: /library or /library/...
  if (/^\/library(\/|$)/.test(path)) return true;
  return false;
}

/**
 * Initializes the content script.
 * 
 * IMPORTANT: We always set up the full infrastructure (styles, UI, observer,
 * SPA hooks) regardless of the current page type. This is because Fab is a
 * React SPA — the user can navigate from a listing detail page back to the
 * store grid without a full page reload. If we skip setup on listing pages,
 * the panel never gets created and can't reappear on navigation.
 * 
 * Visibility is controlled separately via shouldSkipPage().
 */
async function initialize(): Promise<void> {
  console.log('[Fab Filter] Content script loaded on:', window.location.href);
  
  if (!window.location.hostname.includes('fab.com')) {
    console.log('[Fab Filter] Not on fab.com, skipping');
    return;
  }
  
  console.log('[Fab Filter] Initializing...');
  
  try {
    lastUrl = window.location.href;
    await loadSettings();
    injectStyles();
    injectFilterUI();
    setupObserver();
    
    // Only show panel and apply filter on grid pages
    if (shouldSkipPage()) {
      const container = document.getElementById('fab-helper-container');
      if (container) container.style.display = 'none';
      console.log('[Fab Filter] Page skipped (listing detail or library), panel hidden');
    } else {
      setTimeout(applyFilter, 1000);
    }
    
    console.log('[Fab Filter] Ready!');
  } catch (error) {
    console.error('[Fab Filter] Initialization error:', error);
  }
}

// Run initialization
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initialize);
} else {
  initialize();
}

// Re-apply on visibility change (tab switch)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && !shouldSkipPage()) {
    setTimeout(applyFilter, 500);
  }
});

// Detect SPA navigation
// Using popstate + URL polling instead of patching history.pushState/replaceState
// to avoid conflicts with Fab's React router or other extensions.

// 1. Listen for popstate (browser back/forward buttons)
window.addEventListener('popstate', () => handleNavigation());

// 2. Poll for URL changes as the primary SPA detection mechanism
// This is the most reliable approach for React SPAs that may use internal
// routing without triggering standard navigation events.
// Cost: one string comparison every 500ms — negligible.
setInterval(() => {
  if (window.location.href !== lastUrl) {
    handleNavigation();
  }
}, 500);

function handleNavigation(): void {
  const currentUrl = window.location.href;
  if (currentUrl === lastUrl) return;
  lastUrl = currentUrl;
  
  const container = document.getElementById('fab-helper-container');
  if (!container) return;
  
  if (shouldSkipPage()) {
    container.style.display = 'none';
  } else {
    container.style.display = '';
    // Wait for React to render the new page content before filtering
    setTimeout(applyFilter, 800);
  }
}

// Export for testing
export {
  CONFIG,
  isOwnedAsset,
  isFreeAsset,
  findCardContainer,
  applyFilter,
};
