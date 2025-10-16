class MenuTreeSystem {
  constructor() {
    this.apiUrl = 'http://localhost:3000/menus';
    this.selectedMenuId = null;
    this.menus = [];
    this.isEditing = false;

    this.initializeEventListeners();
    this.loadMenuTree();
  }

  initializeEventListeners() {
    // Tree actions
    document
      .getElementById('expand-all')
      .addEventListener('click', () => this.expandAll());
    document
      .getElementById('collapse-all')
      .addEventListener('click', () => this.collapseAll());

    // Form actions
    document
      .getElementById('save-menu')
      .addEventListener('click', () => this.saveMenu());
    document
      .getElementById('new-menu')
      .addEventListener('click', () => this.newMenu());
    document
      .getElementById('delete-menu')
      .addEventListener('click', () => this.deleteMenu());

    // Modal actions
    document
      .getElementById('modal-confirm')
      .addEventListener('click', () => this.confirmAction());
    document
      .getElementById('modal-cancel')
      .addEventListener('click', () => this.closeModal());

    // Click outside modal to close
    document.getElementById('modal').addEventListener('click', (e) => {
      if (e.target.id === 'modal') {
        this.closeModal();
      }
    });

    // Form validation
    document
      .getElementById('menu-name')
      .addEventListener('input', () => this.validateForm());
  }

  async loadMenuTree() {
    try {
      this.showLoading();
      const response = await fetch(this.apiUrl);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      this.menus = await response.json();
      this.renderTree();
      this.hideLoading();
    } catch (error) {
      console.error('Error loading menu tree:', error);
      this.showError('Failed to load menu tree. Please try again.');
    }
  }

  renderTree() {
    const treeContainer = document.getElementById('menu-tree');
    treeContainer.innerHTML = '';

    if (this.menus.length === 0) {
      treeContainer.innerHTML =
        '<div class="loading">No menus found. Click "New" to create your first menu.</div>';
      return;
    }

    this.menus.forEach((menu) => {
      const treeNode = this.createTreeNode(menu);
      treeContainer.appendChild(treeNode);
    });
  }

  createTreeNode(menu, level = 0) {
    const nodeDiv = document.createElement('div');
    nodeDiv.className = 'tree-node';
    nodeDiv.setAttribute('data-menu-id', menu.id);

    const contentDiv = document.createElement('div');
    contentDiv.className = 'tree-node-content';
    contentDiv.style.paddingLeft = `${level * 20}px`;

    const hasChildren = menu.children && menu.children.length > 0;

    const toggleSpan = document.createElement('span');
    toggleSpan.className = hasChildren
      ? 'tree-toggle expanded'
      : 'tree-toggle leaf';

    if (hasChildren) {
      toggleSpan.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleNode(nodeDiv);
      });
    }

    const iconSpan = document.createElement('span');
    iconSpan.className = 'tree-icon';
    iconSpan.innerHTML = menu.icon
      ? `<i class="${menu.icon}"></i>`
      : '<i class="fas fa-folder"></i>';

    const nameSpan = document.createElement('span');
    nameSpan.textContent = menu.name;

    contentDiv.appendChild(toggleSpan);
    contentDiv.appendChild(iconSpan);
    contentDiv.appendChild(nameSpan);

    contentDiv.addEventListener('click', () => this.selectMenu(menu));

    nodeDiv.appendChild(contentDiv);

    if (hasChildren) {
      const childrenDiv = document.createElement('div');
      childrenDiv.className = 'tree-children';

      menu.children.forEach((child) => {
        const childNode = this.createTreeNode(child, level + 1);
        childrenDiv.appendChild(childNode);
      });

      nodeDiv.appendChild(childrenDiv);
    }

    return nodeDiv;
  }

  toggleNode(nodeDiv) {
    const toggle = nodeDiv.querySelector('.tree-toggle');
    const children = nodeDiv.querySelector('.tree-children');

    if (children) {
      const isExpanded = toggle.classList.contains('expanded');

      if (isExpanded) {
        toggle.classList.remove('expanded');
        toggle.classList.add('collapsed');
        children.classList.add('hidden');
      } else {
        toggle.classList.remove('collapsed');
        toggle.classList.add('expanded');
        children.classList.remove('hidden');
      }
    }
  }

  expandAll() {
    const toggles = document.querySelectorAll('.tree-toggle.collapsed');
    toggles.forEach((toggle) => {
      const nodeDiv = toggle.closest('.tree-node');
      if (nodeDiv) {
        this.toggleNode(nodeDiv);
      }
    });
  }

  collapseAll() {
    const toggles = document.querySelectorAll('.tree-toggle.expanded');
    toggles.forEach((toggle) => {
      const nodeDiv = toggle.closest('.tree-node');
      if (nodeDiv) {
        this.toggleNode(nodeDiv);
      }
    });
  }

  selectMenu(menu) {
    // Remove previous selection
    document.querySelectorAll('.tree-node-content.selected').forEach((node) => {
      node.classList.remove('selected');
    });

    // Add selection to current node
    const nodeDiv = document.querySelector(
      `[data-menu-id="${menu.id}"] .tree-node-content`,
    );
    if (nodeDiv) {
      nodeDiv.classList.add('selected');
    }

    this.selectedMenuId = menu.id;
    this.populateForm(menu);
    this.isEditing = true;
  }

  populateForm(menu) {
    document.getElementById('menu-id').value = menu.id;
    document.getElementById('depth').value = menu.depth;
    document.getElementById('parent-data').value = menu.parentId
      ? this.getParentName(menu.parentId)
      : 'Root Level';
    document.getElementById('menu-name').value = menu.name;
    document.getElementById('menu-description').value = menu.description || '';
    document.getElementById('menu-url').value = menu.url || '';
    document.getElementById('menu-icon').value = menu.icon || '';
    document.getElementById('menu-order').value = menu.order;
    document.getElementById('menu-active').checked = menu.isActive;
  }

  getParentName(parentId) {
    // Find parent name recursively
    const findInMenus = (menus) => {
      for (const menu of menus) {
        if (menu.id === parentId) {
          return menu.name;
        }
        if (menu.children) {
          const found = findInMenus(menu.children);
          if (found) return found;
        }
      }
      return null;
    };

    return findInMenus(this.menus) || 'Unknown';
  }

  clearForm() {
    document.getElementById('menu-id').value = '';
    document.getElementById('depth').value = '0';
    document.getElementById('parent-data').value = this.selectedMenuId
      ? this.getParentName(this.selectedMenuId)
      : 'Root Level';
    document.getElementById('menu-name').value = '';
    document.getElementById('menu-description').value = '';
    document.getElementById('menu-url').value = '';
    document.getElementById('menu-icon').value = '';
    document.getElementById('menu-order').value = '0';
    document.getElementById('menu-active').checked = true;
  }

  newMenu() {
    // Clear selection
    document.querySelectorAll('.tree-node-content.selected').forEach((node) => {
      node.classList.remove('selected');
    });

    this.clearForm();
    this.isEditing = false;

    // If a menu was selected, set it as parent
    if (this.selectedMenuId) {
      const selectedMenu = this.findMenuById(this.selectedMenuId);
      if (selectedMenu) {
        document.getElementById('depth').value = selectedMenu.depth + 1;
        document.getElementById('parent-data').value = selectedMenu.name;
      }
    }

    document.getElementById('menu-name').focus();
  }

  findMenuById(id) {
    const findInMenus = (menus) => {
      for (const menu of menus) {
        if (menu.id === id) {
          return menu;
        }
        if (menu.children) {
          const found = findInMenus(menu.children);
          if (found) return found;
        }
      }
      return null;
    };

    return findInMenus(this.menus);
  }

  async saveMenu() {
    if (!this.validateForm()) {
      return;
    }

    const menuData = {
      name: document.getElementById('menu-name').value.trim(),
      description:
        document.getElementById('menu-description').value.trim() || undefined,
      url: document.getElementById('menu-url').value.trim() || undefined,
      icon: document.getElementById('menu-icon').value.trim() || undefined,
      order: parseInt(document.getElementById('menu-order').value) || 0,
      isActive: document.getElementById('menu-active').checked,
    };

    // Add parent ID if creating a child of selected menu
    if (!this.isEditing && this.selectedMenuId) {
      menuData.parentId = this.selectedMenuId;
    }

    try {
      let response;
      if (this.isEditing) {
        response = await fetch(`${this.apiUrl}/${this.selectedMenuId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(menuData),
        });
      } else {
        response = await fetch(this.apiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(menuData),
        });
      }

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to save menu');
      }

      this.showSuccess(
        this.isEditing
          ? 'Menu updated successfully!'
          : 'Menu created successfully!',
      );
      this.loadMenuTree();
    } catch (error) {
      console.error('Error saving menu:', error);
      this.showError(error.message || 'Failed to save menu. Please try again.');
    }
  }

  deleteMenu() {
    if (!this.selectedMenuId) {
      this.showError('Please select a menu to delete.');
      return;
    }

    const selectedMenu = this.findMenuById(this.selectedMenuId);
    const menuName = selectedMenu ? selectedMenu.name : 'this menu';

    this.showModal(
      'Delete Menu',
      `Are you sure you want to delete "${menuName}"? This action cannot be undone.`,
      () => this.performDelete(),
    );
  }

  async performDelete() {
    try {
      const response = await fetch(`${this.apiUrl}/${this.selectedMenuId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to delete menu');
      }

      this.showSuccess('Menu deleted successfully!');
      this.selectedMenuId = null;
      this.clearForm();
      this.loadMenuTree();
    } catch (error) {
      console.error('Error deleting menu:', error);
      this.showError(
        error.message || 'Failed to delete menu. Please try again.',
      );
    }
  }

  validateForm() {
    const name = document.getElementById('menu-name').value.trim();

    if (!name) {
      this.showError('Menu name is required.');
      document.getElementById('menu-name').focus();
      return false;
    }

    if (name.length > 100) {
      this.showError('Menu name must be 100 characters or less.');
      document.getElementById('menu-name').focus();
      return false;
    }

    return true;
  }

  showModal(title, message, confirmCallback) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-message').textContent = message;
    const modal = document.getElementById('modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex', 'show');

    this.confirmCallback = confirmCallback;
  }

  closeModal() {
    const modal = document.getElementById('modal');
    modal.classList.add('hidden');
    modal.classList.remove('flex', 'show');
    this.confirmCallback = null;
  }

  confirmAction() {
    if (this.confirmCallback) {
      this.confirmCallback();
    }
    this.closeModal();
  }

  showLoading() {
    const treeContainer = document.getElementById('menu-tree');
    treeContainer.innerHTML =
      '<div class="loading"><i class="fas fa-spinner fa-spin"></i> Loading menus...</div>';
  }

  hideLoading() {
    // Loading will be hidden when tree is rendered
  }

  showError(message) {
    this.showToast(message, 'error');
  }

  showSuccess(message) {
    this.showToast(message, 'success');
  }

  showToast(message, type) {
    const toastId = type === 'error' ? 'error-toast' : 'success-toast';
    const messageId = type === 'error' ? 'error-message' : 'success-message';

    const toast = document.getElementById(toastId);
    const messageEl = document.getElementById(messageId);

    messageEl.textContent = message;

    // Show toast with slide-in animation
    toast.classList.remove('translate-x-full');
    toast.classList.add('toast-enter');

    // Auto-hide after 4 seconds
    setTimeout(() => {
      toast.classList.remove('toast-enter');
      toast.classList.add('translate-x-full');
    }, 4000);
  }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  window.menuTreeSystem = new MenuTreeSystem();
});
