var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

// main.ts
var import_obsidian = require("obsidian");
var VT = "obsidian-bi-view";
var COLORS = ["#4f8cff", "#00d4aa", "#f7b731", "#fc5c65", "#a55eea", "#45aaf2", "#2bcbba", "#fd9644", "#778beb", "#e66767"];
var DEF = { datasets: [] };
function loadLib(name) {
  if (window[name]) return true;
  try {
    let f = require("fs"), p = require("path");
    eval(f.readFileSync(p.join(__dirname, "libs", name + ".min.js"), "utf8"));
    return !!window[name];
  } catch (e) {
    return false;
  }
}
var ObsidianBiPlugin = class extends import_obsidian.Plugin {
  constructor() {
    super(...arguments);
    __publicField(this, "settings");
  }
  async onload() {
    await this.loadSettings();
    this.registerView(VT, (l) => new BDV(l, this));
    this.addRibbonIcon("bar-chart", "Obsidian BI", () => this.av());
    this.addCommand({ id: "open-bi", name: "\u6253\u5F00 BI \u4EEA\u8868\u76D8", callback: () => this.av() });
    this.addCommand({ id: "bi-import-csv", name: "\u5BFC\u5165 CSV", callback: () => new DM(this.app, this, "csv").open() });
    this.addCommand({ id: "bi-import-excel", name: "\u5BFC\u5165 Excel", callback: () => new DM(this.app, this, "excel").open() });
    this.addSettingTab(new ST(this.app, this));
  }
  async av() {
    let lvs = this.app.workspace.getLeavesOfType(VT);
    if (lvs.length > 0) {
      this.app.workspace.revealLeaf(lvs[0]);
      return;
    }
    let lf = this.app.workspace.getRightLeaf(false);
    if (lf) {
      await lf.setViewState({ type: VT, active: true });
      this.app.workspace.revealLeaf(lf);
    }
  }
  async loadSettings() {
    this.settings = Object.assign({}, DEF, await this.loadData());
  }
  async saveSettings() {
    await this.saveData(this.settings);
  }
  addDS(d) {
    this.settings.datasets.push(d);
    this.saveSettings();
    this.rf();
  }
  rmDS(id) {
    this.settings.datasets = this.settings.datasets.filter((x) => x.id !== id);
    this.saveSettings();
    this.rf();
  }
  rf() {
    this.app.workspace.getLeavesOfType(VT).forEach((l) => {
      if (l.view instanceof BDV) l.view.render();
    });
  }
};
var DM = class extends import_obsidian.Modal {
  constructor(a, p2, m) {
    super(a);
    __publicField(this, "p", p2);
    __publicField(this, "m", m);
  }
  async onAfterOpen() {
    let { contentEl } = this;
    contentEl.addClass("bi-import-modal");
    this.titleEl.setText(this.m === "csv" ? "\u5BFC\u5165 CSV \u6570\u636E" : "\u5BFC\u5165 Excel \u6570\u636E");
    if (this.m === "csv") {
      contentEl.createEl("p", { text: "\u7C98\u8D34 CSV \u6570\u636E\uFF1A" });
      let ta = contentEl.createEl("textarea", { attr: { rows: "6", placeholder: "\u6807\u9898\u884C,\u52171,\u52172\n\u503C1,\u503C2\n..." } });
      let ni = contentEl.createEl("input", { attr: { placeholder: "\u6570\u636E\u96C6\u540D\u79F0\uFF08\u53EF\u9009\uFF09" } });
      let br = contentEl.createDiv({ attr: { style: "display:flex;gap:8px;justify-content:flex-end;margin-top:8px" } });
      br.createEl("button", { text: "\u53D6\u6D88" }).addEventListener("click", () => this.close());
      br.createEl("button", { text: "\u5BFC\u5165", cls: "mod-cta" }).addEventListener("click", async () => {
        let r = ta.value.trim();
        if (!r) {
          new import_obsidian.Notice("\u8BF7\u8F93\u5165\u6570\u636E");
          return;
        }
        try {
          let ls = r.split("\n").filter((l) => l.trim());
          if (ls.length < 2) throw new Error("\u9700\u8981\u6807\u9898\u884C+\u6570\u636E\u884C");
          let cols = ls[0].split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
          let rows = ls.slice(1).map((l) => l.split(",").map((c) => c.trim().replace(/^"|"$/g, "")));
          this.p.addDS({ id: Date.now().toString(), name: ni.value.trim() || "DS " + (this.p.settings.datasets.length + 1), columns: cols, rows, source: "csv" });
          new import_obsidian.Notice("\u5DF2\u5BFC\u5165: " + cols.length + "\u5217 x " + rows.length + "\u884C");
          this.close();
        } catch (e) {
          new import_obsidian.Notice("\u89E3\u6790\u5931\u8D25: " + e.message);
        }
      });
    } else {
      contentEl.createEl("p", { text: "\u4ECE Vault \u4E2D\u9009\u62E9 Excel \u6587\u4EF6 (.xlsx/.xls)\uFF1A" });
      let files = this.app.vault.getFiles().filter((f2) => f2.extension === "xlsx" || f2.extension === "xls");
      let sel = contentEl.createEl("select", { attr: { style: "width:100%;margin:8px 0" } });
      if (files.length === 0) {
        sel.createEl("option", { text: "\u6CA1\u6709\u627E\u5230 Excel \u6587\u4EF6", value: "" });
      } else {
        files.forEach((f2) => sel.createEl("option", { value: f2.path, text: f2.name }));
      }
      contentEl.createEl("p", { text: "\u6216\u4ECE\u672C\u5730\u4E0A\u4F20\uFF1A", attr: { style: "margin-top:8px;font-size:12px;color:var(--text-muted)" } });
      let fi = contentEl.createEl("input", { attr: { type: "file", accept: ".xlsx,.xls" } });
      let ni = contentEl.createEl("input", { attr: { placeholder: "\u6570\u636E\u96C6\u540D\u79F0\uFF08\u53EF\u9009\uFF09" } });
      let br = contentEl.createDiv({ attr: { style: "display:flex;gap:8px;justify-content:flex-end;margin-top:8px" } });
      br.createEl("button", { text: "\u53D6\u6D88" }).addEventListener("click", () => this.close());
      let ib = br.createEl("button", { text: "\u5BFC\u5165", cls: "mod-cta" });
      ib.addEventListener("click", async () => {
        try {
          let data = null;
          let fileName = ni.value.trim() || "DS " + (this.p.settings.datasets.length + 1);
          if (fi.files && fi.files.length > 0) {
            data = await fi.files[0].arrayBuffer();
            fileName = fi.files[0].name.replace(/\.[^.]+$/, "");
          } else if (sel.value) {
            let tf = this.app.vault.getAbstractFileByPath(sel.value);
            if (tf instanceof import_obsidian.TFile) {
              data = await this.app.vault.readBinary(tf);
            }
          }
          if (!data) {
            new import_obsidian.Notice("\u8BF7\u9009\u62E9\u6587\u4EF6");
            return;
          }
          if (!loadLib("xlsx")) {
            new import_obsidian.Notice("XLSX \u5E93\u52A0\u8F7D\u5931\u8D25");
            return;
          }
          let wb = window.XLSX.read(data, { type: "array" });
          let ws = wb.Sheets[wb.SheetNames[0]];
          let json = window.XLSX.utils.sheet_to_json(ws, { header: 1 });
          if (!json || json.length < 2) throw new Error("\u9700\u8981\u6807\u9898\u884C+\u6570\u636E\u884C");
          let cols = json[0].map((c) => String(c != null ? c : ""));
          let rows = json.slice(1).map((r) => r.map((c) => String(c != null ? c : "")));
          this.p.addDS({ id: Date.now().toString(), name: fileName, columns: cols, rows, source: "excel" });
          new import_obsidian.Notice("\u5DF2\u5BFC\u5165: " + fileName + " (" + cols.length + "\u5217 x " + rows.length + "\u884C)");
          this.close();
        } catch (e) {
          new import_obsidian.Notice("\u89E3\u6790\u5931\u8D25: " + e.message);
        }
      });
    }
  }
};
var BDV = class extends import_obsidian.ItemView {
  constructor(l, p2) {
    super(l);
    __publicField(this, "p", p2);
    __publicField(this, "currentChart", null);
  }
  getViewType() {
    return VT;
  }
  getDisplayText() {
    return "Obsidian BI";
  }
  getIcon() {
    return "bar-chart";
  }
  async onOpen() {
    this.render();
  }
  render() {
    let { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("bi-dash-container");
    let hdr = contentEl.createDiv({ cls: "bi-header" });
    let lg = hdr.createDiv({ cls: "bi-logo-group" });
    lg.createDiv({ cls: "bi-logo-icon", text: "B" });
    lg.createSpan({ cls: "bi-logo-text", text: "BI " }).createSpan({ text: "\u5206\u6790" });
    let tb = contentEl.createDiv({ cls: "bi-toolbar" });
    let sel = tb.createEl("select");
    this.p.settings.datasets.forEach((d, i) => {
      sel.createEl("option", { value: String(i), text: d.name + " (" + d.rows.length + "r)" });
    });
    tb.createEl("button", { cls: "bi-btn bi-btn-sm", text: "+ CSV" }).addEventListener("click", () => new DM(this.app, this.p, "csv").open());
    tb.createEl("button", { cls: "bi-btn bi-btn-sm", text: "+ Excel" }).addEventListener("click", () => new DM(this.app, this.p, "excel").open());
    tb.createEl("button", { cls: "bi-btn bi-btn-sm bi-btn-danger", text: "Del" }).addEventListener("click", () => {
      this.p.rmDS(this.p.settings.datasets[parseInt(sel.value)].id);
    });
    sel.addEventListener("change", () => this.render());
    if (this.p.settings.datasets.length === 0) {
      let em = contentEl.createDiv({ cls: "bi-empty" });
      em.createDiv({ cls: "bi-empty-icon", text: "U0001f4ca" });
      em.createEl("p", { cls: "bi-empty-text", text: "\u6682\u65E0\u6570\u636E\u96C6\uFF0C\u8BF7\u5BFC\u5165\u6570\u636E\u5F00\u59CB\u5206\u6790" });
      let er = em.createDiv({ cls: "bi-actions", attr: { style: "justify-content:center" } });
      er.createEl("button", { cls: "bi-btn", text: "\u2B06 \u5BFC\u5165 CSV" }).addEventListener("click", () => new DM(this.app, this.p, "csv").open());
      er.createEl("button", { cls: "bi-btn", text: "\u2B06 \u5BFC\u5165 Excel" }).addEventListener("click", () => new DM(this.app, this.p, "excel").open());
      return;
    }
    let ds = this.p.settings.datasets[parseInt(sel.value)];
    if (!ds) return;
    let kpiRow = contentEl.createDiv({ cls: "bi-kpi-row" });
    this.kpiC(kpiRow, "\u5217\u6570", String(ds.columns.length), ds.columns.join(", "), "info");
    this.kpiC(kpiRow, "\u884C\u6570", String(ds.rows.length), "\u6765\u6E90: " + ds.source, "success");
    let infoRow = contentEl.createDiv({ cls: "bi-info-row" });
    infoRow.createSpan({ cls: "bi-badge bi-badge-info", text: ds.columns.length + " \u5217" });
    infoRow.createSpan({ cls: "bi-badge bi-badge-success", text: ds.rows.length + " \u884C" });
    let tabs = contentEl.createDiv({ cls: "bi-tabs" });
    let tabT = tabs.createEl("button", { cls: "bi-tab bi-tab-active", text: "U0001f4cb \u6570\u636E\u8868" });
    let tabC = tabs.createEl("button", { cls: "bi-tab", text: "U0001f4c8 \u56FE\u8868" });
    let ct = contentEl.createDiv();
    let st = (tab) => {
      ct.empty();
      this.currentChart = null;
      tabT.removeClass("bi-tab-active");
      tabC.removeClass("bi-tab-active");
      if (tab === "t") {
        tabT.addClass("bi-tab-active");
        this.rt(ct, ds);
      } else {
        tabC.addClass("bi-tab-active");
        this.rc(ct, ds);
      }
    };
    tabT.addEventListener("click", () => st("t"));
    tabC.addEventListener("click", () => st("c"));
    st("t");
    let ar = contentEl.createDiv({ cls: "bi-actions", attr: { style: "margin-top:8px;border-top:1px solid var(--background-modifier-border);padding-top:8px" } });
    ar.createEl("button", { cls: "bi-btn bi-btn-sm bi-btn-primary", text: "U0001f5a8 \u5BFC\u51FA PDF" }).addEventListener("click", () => this.exportPDF());
    ar.createEl("button", { cls: "bi-btn bi-btn-sm", text: "\u5BFC\u51FA CSV" }).addEventListener("click", () => this.exportDS(ds, "csv"));
    ar.createEl("button", { cls: "bi-btn bi-btn-sm", text: "\u5BFC\u51FA JSON" }).addEventListener("click", () => this.exportDS(ds, "json"));
  }
  kpiC(parent, label, value, sub, badge) {
    let card = parent.createDiv({ cls: "bi-kpi-card" });
    card.createDiv({ cls: "bi-kpi-label", text: label });
    card.createDiv({ cls: "bi-kpi-value", text: value });
    if (sub) card.createDiv({ cls: "bi-kpi-sub" + (badge ? " " + badge : ""), text: sub });
  }
  rt(ct, ds) {
    let tc = ct.createDiv({ cls: "bi-table-card" });
    let th = tc.createDiv({ cls: "bi-table-hdr" });
    th.createSpan({ text: ds.name });
    let ts = tc.createDiv({ cls: "bi-table-scroll" });
    let tbl = ts.createEl("table");
    let hd = tbl.createEl("thead").createEl("tr");
    ds.columns.forEach((c) => hd.createEl("th", { text: c }));
    let bd = tbl.createEl("tbody");
    ds.rows.slice(0, 500).forEach((r) => {
      let tr = bd.createEl("tr");
      r.forEach((v) => tr.createEl("td", { text: String(v) }));
    });
  }
  rc(ct, ds) {
    let cfg = ct.createDiv({ cls: "bi-chart-cfg" });
    cfg.createEl("label", { text: "\u7C7B\u578B:" });
    let ts = cfg.createEl("select");
    [{ v: "bar", t: "\u67F1\u72B6\u56FE" }, { v: "line", t: "\u6298\u7EBF\u56FE" }, { v: "area", t: "\u9762\u79EF\u56FE" }, { v: "pie", t: "\u997C\u56FE" }, { v: "scatter", t: "\u6563\u70B9\u56FE" }].forEach((o) => ts.createEl("option", { value: o.v, text: o.t }));
    cfg.createEl("label", { text: "X:" });
    let xs = cfg.createEl("select");
    ds.columns.forEach((c) => xs.createEl("option", { value: c, text: c }));
    cfg.createEl("label", { text: "Y:" });
    let ys = cfg.createEl("select");
    ds.columns.forEach((c) => ys.createEl("option", { value: c, text: c }));
    let exportRow = ct.createDiv({ cls: "bi-actions" });
    let pngBtn = exportRow.createEl("button", { cls: "bi-btn bi-btn-sm", text: "U0001f5bc \u5BFC\u51FA PNG" });
    let jpgBtn = exportRow.createEl("button", { cls: "bi-btn bi-btn-sm", text: "U0001f5bc \u5BFC\u51FA JPEG" });
    let svgBtn = exportRow.createEl("button", { cls: "bi-btn bi-btn-sm", text: "U0001f5bc \u5BFC\u51FA SVG" });
    let ch = ct.createDiv({ cls: "bi-chart-card" });
    let cht = ch.createDiv({ cls: "bi-chart-header" });
    cht.createSpan({ cls: "bi-chart-title", text: ds.name + " \u56FE\u8868" });
    let cb = ch.createDiv({ cls: "bi-chart-body" });
    let lc = () => {
      let xCol = xs.value, yCol = ys.value, type = ts.value;
      if (!xCol || !yCol) return;
      let xi = ds.columns.indexOf(xCol), yi = ds.columns.indexOf(yCol);
      if (xi < 0 || yi < 0) return;
      this.drawEC(cb, ds.rows.map((r) => r[xi]), ds.rows.map((r) => Number(r[yi]) || 0), type, xCol, yCol);
    };
    ts.addEventListener("change", lc);
    xs.addEventListener("change", lc);
    ys.addEventListener("change", lc);
    lc();
    pngBtn.addEventListener("click", () => {
      if (this.currentChart) {
        this.exportChartImg("png");
      }
    });
    jpgBtn.addEventListener("click", () => {
      if (this.currentChart) {
        this.exportChartImg("jpeg");
      }
    });
    svgBtn.addEventListener("click", () => {
      if (this.currentChart) {
        this.exportChartSVG();
      }
    });
  }
  drawEC(container, labels, values, type, xL, yL) {
    if (!window.echarts) {
      if (!loadLib("echarts")) {
        container.createEl("p", { text: "ECharts \u52A0\u8F7D\u5931\u8D25" });
        return;
      }
    }
    container.empty();
    if (labels.length === 0) {
      container.createEl("p", { text: "\u65E0\u6570\u636E" });
      return;
    }
    let cd = container.createDiv({ attr: { style: "width:100%;height:100%" } });
    let mc = window.echarts.init(cd);
    this.currentChart = mc;
    let ac = getComputedStyle(document.body).getPropertyValue("--interactive-accent").trim() || "#4f8cff";
    let opt = {
      backgroundColor: "transparent",
      tooltip: { trigger: type === "pie" ? "item" : "axis" },
      color: COLORS
    };
    if (type === "pie") {
      opt.series = [{
        type: "pie",
        radius: ["30%", "55%"],
        data: labels.map((l, i) => ({ name: l, value: values[i] })),
        label: { show: true, formatter: "{b}" },
        itemStyle: { borderRadius: 4 }
      }];
    } else if (type === "scatter") {
      opt.xAxis = { type: "value", name: xL, splitLine: { lineStyle: { type: "dashed", opacity: 0.3 } } };
      opt.yAxis = { type: "value", name: yL, splitLine: { lineStyle: { type: "dashed", opacity: 0.3 } } };
      opt.series = [{ type: "scatter", symbolSize: 10, data: labels.map((l, i) => [Number(l) || 0, values[i]]), itemStyle: { color: ac } }];
    } else {
      opt.grid = { left: "10%", right: "6%", bottom: "15%", containLabel: true };
      opt.xAxis = { type: "category", data: labels, name: xL, axisLabel: { rotate: labels.length > 10 ? 35 : 0 } };
      opt.yAxis = { type: "value", name: yL, splitLine: { lineStyle: { type: "dashed", opacity: 0.3 } } };
      opt.series = [{
        type: type === "area" ? "line" : type,
        data: values,
        areaStyle: type === "area" ? { opacity: 0.3 } : void 0,
        smooth: true,
        lineStyle: { width: 2, color: ac },
        itemStyle: { color: ac },
        markPoint: { data: [{ type: "max", name: "Max" }, { type: "min", name: "Min" }], symbol: "pin", symbolSize: 40 }
      }];
    }
    mc.setOption(opt);
    new ResizeObserver(() => mc.resize()).observe(cd);
  }
  exportChartImg(fmt) {
    if (!this.currentChart) {
      new import_obsidian.Notice("\u6CA1\u6709\u56FE\u8868\u53EF\u5BFC\u51FA");
      return;
    }
    try {
      let url = this.currentChart.getDataURL({ type: fmt, pixelRatio: 2, backgroundColor: "#fff" });
      let a = document.createElement("a");
      a.href = url;
      a.download = "chart." + fmt;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      new import_obsidian.Notice("\u56FE\u8868\u5DF2\u5BFC\u51FA\u4E3A ." + fmt);
    } catch (e) {
      new import_obsidian.Notice("\u5BFC\u51FA\u5931\u8D25: " + e.message);
    }
  }
  exportChartSVG() {
    if (!this.currentChart) {
      new import_obsidian.Notice("\u6CA1\u6709\u56FE\u8868\u53EF\u5BFC\u51FA");
      return;
    }
    try {
      let svg = this.currentChart.getDataURL({ type: "svg", pixelRatio: 1 });
      let base64 = svg.split(",")[1];
      let svgStr = atob(base64);
      let blob = new Blob([svgStr], { type: "image/svg+xml" });
      let url = URL.createObjectURL(blob);
      let a = document.createElement("a");
      a.href = url;
      a.download = "chart.svg";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      new import_obsidian.Notice("\u56FE\u8868\u5DF2\u5BFC\u51FA\u4E3A .svg");
    } catch (e) {
      new import_obsidian.Notice("\u5BFC\u51FA\u5931\u8D25: " + e.message);
    }
  }
  exportPDF() {
    try {
      let ct = this.contentEl;
      let w = window.open("", "_blank");
      if (!w) {
        new import_obsidian.Notice("\u6D4F\u89C8\u5668\u7981\u6B62\u5F39\u7A97\u53E3");
        return;
      }
      let title = "Obsidian BI \u62A5\u8868";
      let ds = this.p.settings.datasets[0];
      let html = "<html><head><title>" + title + "</title>";
      html += "<style>body{font-family:sans-serif;padding:20px;color:#333}h2{color:#4f8cff}table{width:100%;border-collapse:collapse;font-size:12px}th,td{padding:6px 10px;border:1px solid #ddd;text-align:left}th{background:#f5f5f5;font-weight:600}</style></head><body>";
      html += "<h2>" + title + "</h2>";
      html += "<p style='color:#666;font-size:13px'>\u751F\u6210\u65F6\u95F4: " + (/* @__PURE__ */ new Date()).toLocaleString("zh-CN") + "</p>";
      if (ds) {
        html += "<p>\u6570\u636E\u96C6: " + ds.name + " | " + ds.columns.length + "\u5217 x " + ds.rows.length + "\u884C | \u6765\u6E90: " + ds.source + "</p>";
        html += "<table><thead><tr>" + ds.columns.map((c) => "<th>" + c + "</th>").join("") + "</tr></thead><tbody>";
        ds.rows.forEach((r) => {
          html += "<tr>" + r.map((v) => "<td>" + String(v) + "</td>").join("") + "</tr>";
        });
        html += "</tbody></table>";
      } else {
        html += "<p>\u6CA1\u6709\u6570\u636E</p>";
      }
      html += "<p style='color:#999;font-size:11px;margin-top:20px'>Obsidian BI - Generated by Obsidian Plugin</p>";
      html += "</body></html>";
      w.document.write(html);
      w.document.close();
      w.focus();
      w.print();
      new import_obsidian.Notice("\u5DF2\u6253\u5F00\u6253\u5370\u5BF9\u8BDD\u6846\uFF0C\u53EF\u4FDD\u5B58\u4E3A PDF");
    } catch (e) {
      new import_obsidian.Notice("\u5BFC\u51FA PDF \u5931\u8D25: " + e.message);
    }
  }
  async exportDS(ds, fmt) {
    let c, ext;
    if (fmt === "csv") {
      c = ds.columns.join(",") + "\n" + ds.rows.map((r) => r.map((x) => '"' + String(x).replace(/"/g, '""') + '"').join(",")).join("\n");
      ext = "csv";
    } else {
      c = JSON.stringify(ds.rows.map((r) => {
        let o = {};
        ds.columns.forEach((col, i) => o[col] = r[i]);
        return o;
      }), null, 2);
      ext = "json";
    }
    let fn = ds.name.replace(/[\\/:*?"<>|]/g, "_") + "." + ext;
    try {
      await this.app.vault.create(fn, c);
      new import_obsidian.Notice("\u5DF2\u5BFC\u51FA: " + fn);
    } catch (e) {
      let ex = this.app.vault.getAbstractFileByPath(fn);
      if (ex instanceof import_obsidian.TFile) {
        await this.app.vault.modify(ex, c);
        new import_obsidian.Notice("\u5DF2\u66F4\u65B0: " + fn);
      } else {
        new import_obsidian.Notice("\u5BFC\u51FA\u5931\u8D25: " + e.message);
      }
    }
  }
};
var ST = class extends import_obsidian.PluginSettingTab {
  constructor(a, p2) {
    super(a, p2);
    __publicField(this, "p", p2);
  }
  display() {
    let { containerEl } = this;
    containerEl.empty();
    containerEl.createEl("h2", { text: "Obsidian BI \u8BBE\u7F6E" });
    containerEl.createEl("p", { text: "\u5F53\u524D\u6570\u636E\u96C6: " + this.p.settings.datasets.length + " \u4E2A", attr: { style: "color:var(--text-muted)" } });
    this.p.settings.datasets.forEach((d) => {
      let item = containerEl.createDiv({ cls: "bi-setting-item" });
      item.createSpan({ text: d.name, attr: { style: "font-size:13px;font-weight:500" } });
      item.createSpan({ text: d.columns.length + "c x " + d.rows.length + "r - " + d.source, attr: { style: "font-size:11px;color:var(--text-muted)" } });
      item.createEl("button", { cls: "bi-btn bi-btn-sm bi-btn-danger", text: "\u5220\u9664" }).addEventListener("click", () => {
        this.p.rmDS(d.id);
        this.display();
      });
    });
  }
};
module.exports = ObsidianBiPlugin;
