const api = require("../../utils/api");

Page({
  data: {
    phone: "",
    status: "",
    user: null,
    tokenPreview: ""
  },

  onLoad() {
    // 若已登录则拉取 /me
    api.me().then(res => {
      this.setData({
        user: res,
        status: "已登录",
        tokenPreview: (wx.getStorageSync("token") || "").slice(0, 16) + "..."
      });
    }).catch(() => {});
  },

  onInputPhone(e) {
    this.setData({ phone: e.detail.value });
  },

  async onLogin() {
    const phone = (this.data.phone || "").trim();
    if (!phone) {
      this.setData({ status: "请输入手机号（演示）" });
      return;
    }
    this.setData({ status: "登录中..." });
    try {
      const r = await api.login({ phone });
      api.setToken(r.token);
      const m = await api.me();
      this.setData({
        user: m,
        status: "登录成功",
        tokenPreview: r.token.slice(0, 16) + "..."
      });
    } catch (e) {
      this.setData({ status: "登录失败：" + (e.message || "未知错误") });
    }
  }
});