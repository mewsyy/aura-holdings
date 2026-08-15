/**
 * AURA CAPITAL GROUP - MAIN APPLICATION LOGIC
 * Lifecycle, scroll reveal animations, subsidiaries switchboard, and modal interactions
 */

(function() {
  'use strict';

  function initApp() {
    setupScrollReveals();
    setupSubsidiaryTabs();
    setupModal();
    setupMobileNav();
  }

  // 1. Scroll Reveal Observer
  function setupScrollReveals() {
    // Reveal handler
  }

  // 2. Subsidiaries Tab Switchboard
  function setupSubsidiaryTabs() {
    const tabButtons = document.querySelectorAll('.sub-tab-btn');
    const panels = document.querySelectorAll('.subsidiary-content-panel');

    tabButtons.forEach(btn => {
      btn.addEventListener('click', function() {
        const targetId = this.getAttribute('data-target-tab');
        
        tabButtons.forEach(b => b.classList.remove('active'));
        panels.forEach(p => p.classList.remove('active'));

        this.classList.add('active');
        const targetPanel = document.getElementById(targetId);
        if (targetPanel) {
          targetPanel.classList.add('active');
        }
      });
    });
  }

  // 3. Institutional Access Modal
  function setupModal() {
    const openBtns = document.querySelectorAll('[data-open-modal]');
    const closeBtns = document.querySelectorAll('[data-close-modal]');
    const overlay = document.getElementById('institutionalModal');
    const form = document.getElementById('institutionalForm');
    const successMsg = document.getElementById('modalSuccessNotice');

    openBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        if (overlay) {
          overlay.classList.add('active');
          document.body.style.overflow = 'hidden';
        }
      });
    });

    closeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        if (overlay) {
          overlay.classList.remove('active');
          document.body.style.overflow = '';
          if (successMsg) successMsg.style.display = 'none';
          if (form) {
            form.style.display = 'block';
            form.reset();
          }
        }
      });
    });

    if (overlay) {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
          overlay.classList.remove('active');
          document.body.style.overflow = '';
        }
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && overlay && overlay.classList.contains('active')) {
        overlay.classList.remove('active');
        document.body.style.overflow = '';
      }
    });

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        // Visual confirmation
        form.style.display = 'none';
        if (successMsg) successMsg.style.display = 'block';
      });
    }
  }

  // 4. Mobile Navigation
  function setupMobileNav() {
    const trigger = document.getElementById('mobileNavTrigger');
    const navIsland = document.getElementById('navIsland');

    if (trigger && navIsland) {
      trigger.addEventListener('click', () => {
        const isExpanded = navIsland.getAttribute('data-expanded') === 'true';
        navIsland.setAttribute('data-expanded', !isExpanded);
        
        const links = navIsland.querySelector('.nav-links');
        if (links) {
          links.style.display = isExpanded ? 'none' : 'flex';
          links.style.flexDirection = 'column';
          links.style.position = 'absolute';
          links.style.top = '100%';
          links.style.left = '0';
          links.style.right = '0';
          links.style.background = '#FFFFFF';
          links.style.padding = '20px';
          links.style.borderRadius = '16px';
          links.style.marginTop = '8px';
          links.style.boxShadow = '0 12px 32px rgba(0,0,0,0.1)';
          links.style.border = '1px solid rgba(18, 19, 20, 0.08)';
        }
      });
    }
  }

  window.addEventListener('DOMContentLoaded', initApp);
})();
