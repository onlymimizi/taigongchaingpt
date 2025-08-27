const API_BASE = "http://localhost:3000"; // 按需修改为你的后端地址

function getToken() {
  try { return wx.getStorageSync("token") || ""; } catch { return ""; }
}
function setToken(token) {
  try { wx.setStorageSync("token", token || ""); } catch {}
}

function request(path, method = "GET", data = {}, headers = {}) {
  return new Promise((resolve, reject) => {
    wx.request({
      url: API_BASE + path,
      method,
      data,
      header: {
        "Content-Type": "application/json",
        ...headers
      },
      success: (res) => {
        const data = res.data || {};
        if (res.statusCode >= 200 && res.statusCode < 300 && !data.error) {
          resolve(data);
        } else {
          reject(new Error(data.error || ("HTTP " + res.statusCode)));
        }
      },
      fail: (err) => reject(err)
    });
  });
}

function uploadFile(path, field = "file") {
  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: API_BASE + "/ipfs/upload",
      filePath: path,
      name: field,
      success(res) {
        try {
          const data = JSON.parse(res.data);
          if (data && data.ok) resolve(data);
          else reject(new Error(data.error || "上传失败"));
        } catch (e) {
          reject(e);
        }
      },
      fail(err) { reject(err); }
    });
  });
}

// Auth
function login(payload) {
  return request("/auth/login", "POST", payload);
}
function me() {
  const token = getToken();
  return request("/me", "GET", {}, token ? { Authorization: "Bearer " + token } : {});
}

// Proof & SBT & Verify
function ipfsUpload(filePath) {
  return uploadFile(filePath, "file");
}
function proofSubmit({ sbtId, cid, contentHash }) {
  const token = getToken();
  if (!token) return Promise.reject(new Error("未登录"));
  return request("/proof/submit", "POST", { sbtId, cid, contentHash }, { Authorization: "Bearer " + token });
}
function getProof(proofId) {
  return request("/proof/" + encodeURIComponent(proofId), "GET");
}
function verifyImage(filePath) {
  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: API_BASE + "/verify/image",
      filePath,
      name: "file",
      success(res) {
        try {
          const data = JSON.parse(res.data);
          if (data.error) return reject(new Error(data.error));
          resolve(data);
        } catch (e) { reject(e); }
      },
      fail(err) { reject(err); }
    });
  });
}
function verifyByHash(contentHash) {
  return request("/verify/byHash?contentHash=" + encodeURIComponent(contentHash), "GET");
}
function getSbtOf(address) {
  return request("/sbt/of/" + encodeURIComponent(address), "GET");
}

module.exports = {
  API_BASE,
  getToken,
  setToken,
  request,
  uploadFile,
  // APIs
  login,
  me,
  ipfsUpload,
  proofSubmit,
  getProof,
  verifyImage,
  verifyByHash,
  getSbtOf
};