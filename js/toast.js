/**
 * NaughtyChess Toast & Modal System
 * Replaces browser's default alert() and confirm() with themed modals
 */

// Toast container - create if not exists
function getToastContainer() {
  let container = document.getElementById('nc-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'nc-toast-container';
    container.className = 'fixed top-4 right-4 z-[100] flex flex-col gap-2 max-w-sm';
    document.body.appendChild(container);
  }
  return container;
}

// Create and show a toast notification
function showToast(title, message, type = 'info', duration = 3000) {
  const container = getToastContainer();
  
  const colors = {
    success: { bg: 'bg-emerald-500/20', border: 'border-emerald-500/50', text: 'text-emerald-400', icon: '✓' },
    error: { bg: 'bg-red-500/20', border: 'border-red-500/50', text: 'text-red-400', icon: '✕' },
    warning: { bg: 'bg-amber-500/20', border: 'border-amber-500/50', text: 'text-amber-400', icon: '⚠' },
    info: { bg: 'bg-blue-500/20', border: 'border-blue-500/50', text: 'text-blue-400', icon: 'ℹ' }
  };
  
  const style = colors[type] || colors.info;
  
  const toast = document.createElement('div');
  toast.className = `${style.bg} ${style.border} border backdrop-blur-xl rounded-xl p-4 shadow-2xl transform transition-all duration-300 translate-x-full opacity-0`;
  toast.innerHTML = `
    <div class="flex items-start gap-3">
      <div class="w-8 h-8 rounded-lg ${style.bg} ${style.border} border grid place-items-center ${style.text} font-bold text-lg flex-shrink-0">
        ${style.icon}
      </div>
      <div class="flex-1 min-w-0">
        <p class="font-semibold text-stone-100 text-sm">${title}</p>
        <p class="text-stone-400 text-xs mt-0.5">${message}</p>
      </div>
      <button onclick="this.closest('.toast-item')?.remove()" class="text-stone-500 hover:text-stone-300 transition-colors">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
        </svg>
      </button>
    </div>
  `;
  toast.classList.add('toast-item');
  
  container.appendChild(toast);
  
  // Animate in
  requestAnimationFrame(() => {
    toast.classList.remove('translate-x-full', 'opacity-0');
  });
  
  // Auto remove
  if (duration > 0) {
    setTimeout(() => {
      toast.classList.add('translate-x-full', 'opacity-0');
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }
  
  return toast;
}

// Confirm modal - returns Promise<boolean>
function showConfirmModal(title, message, confirmText = 'Confirm', cancelText = 'Cancel') {
  return new Promise((resolve) => {
    // Remove existing modal if any
    document.getElementById('nc-confirm-modal')?.remove();
    
    const modal = document.createElement('div');
    modal.id = 'nc-confirm-modal';
    modal.className = 'fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 opacity-0 transition-opacity duration-200';
    modal.innerHTML = `
      <div class="w-full max-w-md rounded-2xl border border-amber-900/30 bg-neutral-900/95 shadow-2xl p-6 transform scale-95 transition-transform duration-200">
        <div class="flex items-start gap-4">
          <div class="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-500/30 grid place-items-center text-amber-400 flex-shrink-0">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
          </div>
          <div class="flex-1">
            <h3 class="text-lg font-bold text-stone-100">${title}</h3>
            <p class="text-sm text-stone-400 mt-1">${message}</p>
            <div class="mt-5 grid grid-cols-2 gap-3">
              <button id="nc-confirm-cancel" class="py-2.5 rounded-xl border border-stone-700 text-stone-300 hover:bg-neutral-800 transition-colors font-medium">
                ${cancelText}
              </button>
              <button id="nc-confirm-ok" class="py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 font-semibold text-white transition-colors">
                ${confirmText}
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
    
    document.body.appendChild(modal);
    
    // Animate in
    requestAnimationFrame(() => {
      modal.classList.remove('opacity-0');
      modal.querySelector('div').classList.remove('scale-95');
    });
    
    const close = (result) => {
      modal.classList.add('opacity-0');
      modal.querySelector('div').classList.add('scale-95');
      setTimeout(() => {
        modal.remove();
        resolve(result);
      }, 200);
    };
    
    modal.querySelector('#nc-confirm-ok').addEventListener('click', () => close(true));
    modal.querySelector('#nc-confirm-cancel').addEventListener('click', () => close(false));
    
    // Close on backdrop click
    modal.addEventListener('click', (e) => {
      if (e.target === modal) close(false);
    });
    
    // Close on Escape
    const escHandler = (e) => {
      if (e.key === 'Escape') {
        document.removeEventListener('keydown', escHandler);
        close(false);
      }
    };
    document.addEventListener('keydown', escHandler);
  });
}

// Alert modal (same as confirm but with just OK button)
function showAlertModal(title, message, buttonText = 'OK') {
  return new Promise((resolve) => {
    document.getElementById('nc-alert-modal')?.remove();
    
    const modal = document.createElement('div');
    modal.id = 'nc-alert-modal';
    modal.className = 'fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 opacity-0 transition-opacity duration-200';
    modal.innerHTML = `
      <div class="w-full max-w-md rounded-2xl border border-amber-900/30 bg-neutral-900/95 shadow-2xl p-6 transform scale-95 transition-transform duration-200">
        <div class="flex items-start gap-4">
          <div class="w-12 h-12 rounded-xl bg-blue-500/15 border border-blue-500/30 grid place-items-center text-blue-400 flex-shrink-0">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
          </div>
          <div class="flex-1">
            <h3 class="text-lg font-bold text-stone-100">${title}</h3>
            <p class="text-sm text-stone-400 mt-1">${message}</p>
            <div class="mt-5">
              <button id="nc-alert-ok" class="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 font-semibold text-white transition-colors">
                ${buttonText}
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
    
    document.body.appendChild(modal);
    
    requestAnimationFrame(() => {
      modal.classList.remove('opacity-0');
      modal.querySelector('div').classList.remove('scale-95');
    });
    
    const close = () => {
      modal.classList.add('opacity-0');
      modal.querySelector('div').classList.add('scale-95');
      setTimeout(() => {
        modal.remove();
        resolve();
      }, 200);
    };
    
    modal.querySelector('#nc-alert-ok').addEventListener('click', close);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) close();
    });
    
    const escHandler = (e) => {
      if (e.key === 'Escape') {
        document.removeEventListener('keydown', escHandler);
        close();
      }
    };
    document.addEventListener('keydown', escHandler);
  });
}

// Export for module usage
if (typeof window !== 'undefined') {
  window.showToast = showToast;
  window.showConfirmModal = showConfirmModal;
  window.showAlertModal = showAlertModal;
}
