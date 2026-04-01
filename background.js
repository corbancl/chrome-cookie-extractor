// background.js - Service Worker

// 监听来自 popup 的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getCookies') {
    handleGetCookies(request.url, sendResponse);
    return true; // 异步响应
  }
  if (request.action === 'getAllCookies') {
    handleGetAllCookies(sendResponse);
    return true;
  }
  if (request.action === 'deleteCookie') {
    handleDeleteCookie(request.cookie, sendResponse);
    return true;
  }
});

// 获取指定 URL 的 Cookie
async function handleGetCookies(url, sendResponse) {
  try {
    const cookies = await chrome.cookies.getAll({ url });
    sendResponse({ success: true, cookies });
  } catch (error) {
    sendResponse({ success: false, error: error.message });
  }
}

// 获取所有 Cookie
async function handleGetAllCookies(sendResponse) {
  try {
    const cookies = await chrome.cookies.getAll({});
    sendResponse({ success: true, cookies });
  } catch (error) {
    sendResponse({ success: false, error: error.message });
  }
}

// 删除指定 Cookie
async function handleDeleteCookie(cookie, sendResponse) {
  try {
    const url = `${cookie.secure ? 'https' : 'http'}://${cookie.domain.replace(/^\./, '')}${cookie.path}`;
    await chrome.cookies.remove({ url, name: cookie.name });
    sendResponse({ success: true });
  } catch (error) {
    sendResponse({ success: false, error: error.message });
  }
}
