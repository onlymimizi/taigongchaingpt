const api = require("../../utils/api");

function ipfsToHttp(uri) {
  if (!uri) return "";
  return uri.startsWith("ipfs://") ? "https://ipfs.io/ipfs/" + uri.replace("ipfs://", "") : uri;
}

Page({
  data: {
    address: "",
    status: "",
    cert: null, // { exists, tokenId, owner, tokenURI }
    meta: null  // parsed json
  },

  onInputAddr(e) {
    this.setData({ address: e.detail.value });
  },

  async onQuery() {
    const addr = (this.data.address || "").trim();
    if (!(addr.startsWith("0x") && addr.length === 42)) {
      this.setData({ status: "请输入合法的以太坊地址" });
      return;
    }
    this.setData({ status: "查询中...", cert: null, meta: null });
    try {
      const d = await api.getSbtOf(addr);
      this.setData({ cert: d, status: d.exists ? "已找到证书" : "未找到证书" });
      if (d.tokenURI) {
        const url = ipfsToHttp(d.tokenURI);
        wx.request({
          url,
          method: "GET",
          success: (res) => {
            this.setData({ meta: res.data || {} });
          },
          fail: () => {
            this.setData({ meta: { error: "元数据请求失败" } });
          }
        });
      }
    } catch (e) {
      this.setData({ status: "查询失败：" + (e.message || "网络错误") });
    }
  }
});