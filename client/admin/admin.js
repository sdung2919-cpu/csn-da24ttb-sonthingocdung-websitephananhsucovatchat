(() => {
  const USER_KEY = 'tvu_current_user';

  function readCurrentUser() {
    try {
      const storedUser = localStorage.getItem(USER_KEY);
      if (!storedUser) return null;

      const currentUser = JSON.parse(storedUser);
      return currentUser && typeof currentUser === 'object' && !Array.isArray(currentUser)
        ? currentUser
        : null;
    } catch (error) {
      console.error('Không thể đọc phiên đăng nhập quản trị:', error);
      return null;
    }
  }

  function isAdmin(currentUser) {
    return currentUser?.role === 'admin' || currentUser?.roleCode === 'admin';
  }

  function redirectToLogin() {
    window.location.replace('../login.html');
  }

  function getCurrentUserDisplayName() {
    const fullName = [currentUser.fullName, currentUser.fullname, currentUser.name]
      .find(name => typeof name === 'string' && name.trim());
    const displayName = fullName ? fullName.trim() : 'Ban Quản trị CSVC';
    return displayName === 'Ban Quản Trị CSVC' ? 'Ban Quản trị CSVC' : displayName;
  }

  let currentUser = readCurrentUser();
  if (!isAdmin(currentUser)) {
    redirectToLogin();
    return;
  }

  function initializeHeader() {
    const accountName = document.getElementById('adminAccountName');
    const logoutButton = document.getElementById('adminLogoutButton');
    const navbar = document.querySelector('.navbar');
    const navLinks = document.getElementById('adminNavLinks');
    const navToggle = document.getElementById('adminNavToggle');

    if (!accountName || !logoutButton || !navbar || !navLinks || !navToggle) {
      throw new Error('Không tìm thấy đầy đủ thành phần tài khoản quản trị trên thanh điều hướng.');
    }

    function renderAccountName() {
      const displayName = getCurrentUserDisplayName();
      accountName.textContent = displayName;
      accountName.title = displayName;
    }

    function setNavigationOpen(isOpen) {
      navLinks.classList.toggle('is-open', isOpen);
      navToggle.setAttribute('aria-expanded', String(isOpen));
      navToggle.setAttribute('aria-label', isOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng');
    }

    renderAccountName();

    navToggle.addEventListener('click', () => {
      setNavigationOpen(!navLinks.classList.contains('is-open'));
    });

    navLinks.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => setNavigationOpen(false));
    });

    document.addEventListener('click', event => {
      if (!navbar.contains(event.target)) setNavigationOpen(false);
    });

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') setNavigationOpen(false);
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 1100) setNavigationOpen(false);
    });

    logoutButton.addEventListener('click', () => {
      if (!window.confirm('Bạn có chắc chắn muốn đăng xuất?')) return;

      localStorage.removeItem(USER_KEY);
      localStorage.removeItem('user');
      redirectToLogin();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeHeader, { once: true });
  } else {
    initializeHeader();
  }

  window.addEventListener('storage', event => {
    if (event.key !== USER_KEY && event.key !== null) return;

    currentUser = readCurrentUser();
    if (!isAdmin(currentUser)) {
      redirectToLogin();
      return;
    }

    const accountName = document.getElementById('adminAccountName');
    if (accountName) {
      const displayName = getCurrentUserDisplayName();
      accountName.textContent = displayName;
      accountName.title = displayName;
    }
  });
})();
