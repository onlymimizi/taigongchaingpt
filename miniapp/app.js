App({
  globalData: {
    user: null
  },
  onLaunch() {
    // 可在此读取 token/用户信息
    try {
      const token = wx.getStorageSync("token");
      if (token) {
        console.log("Token loaded");
      }
    } catch {}
  }
});