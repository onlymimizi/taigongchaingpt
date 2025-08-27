const api = require("../../utils/api");

Page({
  data: {
    proofId: "",
    status: "",
    result: null, // { exists, submitter, sbtId, cid, contentHash, timestamp }
    fileResult: null // { matched, proofId, contentHash, proof? }
  },

  onInputProofId(e) {
    this.setData({ proofId: e.detail.value });
  },

  async onScan() {
    this.setData({ status: "打开扫码...", result: null, fileResult: null });
    try {
      const r = await wx.scanCode({ scanType: ["qrCode", "barCode"] });
      const txt = (r.result || "").trim();
      let pid = "";
      if (txt.startsWith("0x") && txt.length === 66) {
        pid = txt;
      } else {
        // 尝试从 URL 中解析 proofId 参数
        try {
          const url = new URL(txt);
          const q = url.searchParams.get("proofId");
          if (q && q.startsWith("0x") && q.length === 66) pid = q;
        } catch {}
      }
      if (!pid) {
        this.setData({ status: "二维码中未识别到合法 proofId" });
        return;
      }
      this.setData({ proofId: pid });
      await this.onQuery();
    } catch (e) {
      this.setData({ status: "已取消扫码" });
    }
  },

  async onQuery() {
    const proofId = (this.data.proofId || "").trim();
    if (!proofId.startsWith("0x") || proofId.length !== 66) {
      this.setData({ status: "请输入合法的 proofId（0x+64hex）" });
      return;
    }
    this.setData({ status: "查询中...", result: null, fileResult: null });
    try {
      const d = await api.getProof(proofId);
      this.setData({ result: d, status: d.exists ? "已登记" : "未找到凭证" });
    } catch (e) {
      this.setData({ status: "查询失败：" + (e.message || "网络错误") });
    }
  },

  async onPickImage() {
    try {
      const r = await wx.chooseImage({ count: 1, sizeType: ["original", "compressed"], sourceType: ["album", "camera"] });
      const path = r.tempFilePaths?.[0] || "";
      if (!path) return;
      this.setData({ status: "校验中...", fileResult: null, result: null });
      const vr = await api.verifyImage(path);
      // { matched, proofId, contentHash, proof }
      this.setData({
        fileResult: vr,
        status: vr.matched ? "图像匹配，已在链上登记" : "未匹配到凭证"
      });
    } catch (e) {
      this.setData({ status: "选择/校验失败：" + (e.message || "未知错误") });
    }
  }
});