var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

// main.ts
var import_obsidian = require("obsidian");
var VIEW_TYPE_BI = "obsidian-bi-view";
var DEFAULT_SETTINGS = {
  datasets: [],
  defaultChartType: "bar"
};
var ObsidianBiPlugin = class extends import_obsidian.Plugin {
  constructor() {
    super(...arguments);
    __publicField(this, "settings");
  }
  async onload() {
    await this.loadSettings();
    this.registerView(VIEW_TYPE_BI, (leaf) => new BiDashboardView(leaf, this));
    this.addRibbonIcon("bar-chart", "Obsidian BI", () => this.activateView());
    this.addCommand({ id: "open-bi-dashboard", name: "\u6253\u5F00BI\u4EEA\u8868\u76D8", callback: () => this.activateView() });
    this.addCommand({ id: "import-csv", name: "\u5BFC\u5165CSV\u6570\u636E", callback: () => new DataImportModal(this.app, this, "csv").open() });
    this.addCommand({ id: "import-excel", name: "\u5BFC\u5165Excel\u6570\u636E", callback: () => new DataImportModal(this.app, this, "excel").open() });
    this.addSettingTab(new BiSettingTab(this.app, this));
  }
  async activateView() {
    const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_BI);
    if (leaves.length > 0) {
      this.app.workspace.revealLeaf(leaves[0]);
      return;
    }
    const leaf = this.app.workspace.getRightLeaf(false);
    if (leaf) {
      await leaf.setViewState({ type: VIEW_TYPE_BI, active: true });
      this.app.workspace.revealLeaf(leaf);
    }
  }
  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }
  async saveSettings() {
    await this.saveData(this.settings);
  }
  addDataset(ds) {
    this.settings.datasets.push(ds);
    this.saveSettings();
    this.refreshViews();
  }
  removeDataset(id) {
    this.settings.datasets = this.settings.datasets.filter((d) => d.id !== id);
    this.saveSettings();
    this.refreshViews();
  }
  refreshViews() {
    this.app.workspace.getLeavesOfType(VIEW_TYPE_BI).forEach((l) => {
      if (l.view instanceof BiDashboardView) l.view.render();
    });
  }
};
var DataImportModal = class extends import_obsidian.Modal {
  constructor(app, plugin, mode) {
    super(app);
    __publicField(this, "plugin", plugin);
    __publicField(this, "mode", mode);
  }
  async onAfterOpen() {
    const { contentEl } = this;
    this.titleEl.setText(this.mode === "csv" ? "\u5BFC\u5165 CSV" : this.mode === "excel" ? "\u5BFC\u5165 Excel" : "\u5BFC\u5165\u6570\u636E");
    contentEl.createEl("p", { text: "\u4ECE vault \u4E2D\u9009\u62E9\u6587\u4EF6\u6216\u7C98\u8D34\u6570\u636E\uFF1A" });
    const textArea = contentEl.createEl("textarea", { attr: { rows: "8", style: "width:100%;font-family:monospace" } });
    textArea.setAttr("placeholder", this.mode === "csv" ? "\u7C98\u8D34 CSV \u6570\u636E\uFF0C\u6216\u8F93\u5165\u6587\u4EF6\u8DEF\u5F84..." : "\u7C98\u8D34 JSON \u6570\u636E...");
    const nameInput = contentEl.createEl("input", { attr: { placeholder: "\u6570\u636E\u96C6\u540D\u79F0\uFF08\u53EF\u9009\uFF09", style: "width:100%;margin:8px 0" } });
    const btnRow = contentEl.createDiv({ attr: { style: "display:flex;gap:8px;justify-content:flex-end" } });
    const cancelBtn = btnRow.createEl("button", { text: "\u53D6\u6D88" });
    cancelBtn.addEventListener("click", () => this.close());
    const importBtn = btnRow.createEl("button", { text: "\u5BFC\u5165", cls: "mod-cta" });
    importBtn.addEventListener("click", async () => {
      var _a, _b, _c;
      const raw = textArea.value.trim();
      if (!raw) {
        new import_obsidian.Notice("\u8BF7\u8F93\u5165\u6570\u636E");
        return;
      }
      try {
        let rows = [];
        let columns = [];
        if (this.mode === "csv") {
          const lines = raw.split("\n").filter((l) => l.trim());
          if (lines.length < 2) throw new Error("\u81F3\u5C11\u9700\u8981\u6807\u9898\u884C+1\u884C\u6570\u636E");
          columns = lines[0].split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
          rows = lines.slice(1).map((l) => l.split(",").map((c) => c.trim().replace(/^"|"$/g, "")));
        } else if (this.mode === "excel") {
          const data = JSON.parse(raw);
          columns = data.columns || Object.keys(((_a = data.rows) == null ? void 0 : _a[0]) || {});
          rows = (_c = (_b = data.rows) == null ? void 0 : _b.map((r) => columns.map((c) => {
            var _a2;
            return String((_a2 = r[c]) != null ? _a2 : "");
          }))) != null ? _c : data;
        }
        const ds = {
          id: Date.now().toString(),
          name: nameInput.value.trim() || "\u6570\u636E\u96C6 " + (this.plugin.settings.datasets.length + 1),
          columns,
          rows,
          source: this.mode,
          importedAt: Date.now()
        };
        this.plugin.addDataset(ds);
        new import_obsidian.Notice("\u5DF2\u5BFC\u5165: " + ds.name + " (" + rows.length + "\u884C x " + columns.length + "\u5217)");
        this.close();
      } catch (e) {
        new import_obsidian.Notice("\u89E3\u6790\u5931\u8D25: " + e.message);
      }
    });
  }
};
var BiDashboardView = class extends import_obsidian.ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    __publicField(this, "plugin");
    this.plugin = plugin;
  }
  getViewType() {
    return VIEW_TYPE_BI;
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
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl("h2", { text: "\u{1F4CA} Obsidian BI \u4EEA\u8868\u76D8" });
    if (this.plugin.settings.datasets.length === 0) {
      contentEl.createEl("p", { text: "\u8FD8\u6CA1\u6709\u6570\u636E\u96C6\u3002", attr: { style: "color:var(--text-muted)" } });
      const btnRow = contentEl.createDiv({ attr: { style: "display:flex;gap:8px;margin-top:8px" } });
      btnRow.createEl("button", { text: "\u5BFC\u5165 CSV" }).addEventListener("click", () => new DataImportModal(this.app, this.plugin, "csv").open());
      btnRow.createEl("button", { text: "\u5BFC\u5165 Excel/JSON" }).addEventListener("click", () => new DataImportModal(this.app, this.plugin, "excel").open());
      return;
    }
    const selectorRow = contentEl.createDiv({ attr: { style: "display:flex;gap:8px;align-items:center;margin-bottom:12px;flex-wrap:wrap" } });
    const sel = selectorRow.createEl("select");
    this.plugin.settings.datasets.forEach((ds2, i) => {
      sel.createEl("option", { value: String(i), text: ds2.name + " (" + ds2.rows.length + "\u884C)" });
    });
    selectorRow.createEl("button", { text: "+ CSV" }).addEventListener("click", () => new DataImportModal(this.app, this.plugin, "csv").open());
    selectorRow.createEl("button", { text: "+ Excel" }).addEventListener("click", () => new DataImportModal(this.app, this.plugin, "excel").open());
    const delBtn = selectorRow.createEl("button", { text: "\u5220\u9664", attr: { style: "color:var(--text-error)" } });
    delBtn.addEventListener("click", () => {
      const idx = parseInt(sel.value);
      this.plugin.removeDataset(this.plugin.settings.datasets[idx].id);
    });
    sel.addEventListener("change", () => this.render());
    const ds = this.plugin.settings.datasets[parseInt(sel.value)];
    if (!ds) return;
    const info = contentEl.createDiv({ attr: { style: "display:flex;gap:16px;margin:8px 0;font-size:12px;color:var(--text-muted)" } });
    info.createSpan({ text: "\u5217: " + ds.columns.length });
    info.createSpan({ text: "\u884C: " + ds.rows.length });
    info.createSpan({ text: "\u6765\u6E90: " + ds.source });
    const tabRow = contentEl.createDiv({ attr: { style: "display:flex;gap:4px;margin:8px 0;border-bottom:1px solid var(--background-modifier-border)" } });
    let activeTab = "table";
    const tableTab = tabRow.createEl("button", { text: "\u{1F4CB} \u6570\u636E\u8868", cls: "mod-cta" });
    const chartTab = tabRow.createEl("button", { text: "\u{1F4C8} \u56FE\u8868" });
    const container = contentEl.createDiv();
    const showTable = () => {
      container.empty();
      activeTab = "table";
      tableTab.addClass("mod-cta");
      chartTab.removeClass("mod-cta");
      this.renderTable(container, ds);
    };
    const showChart = () => {
      container.empty();
      activeTab = "chart";
      chartTab.addClass("mod-cta");
      tableTab.removeClass("mod-cta");
      this.renderChart(container, ds);
    };
    tableTab.addEventListener("click", showTable);
    chartTab.addEventListener("click", showChart);
    showTable();
  }
  renderTable(container, ds) {
    const wrap = container.createDiv({ attr: { style: "overflow-x:auto;border:1px solid var(--background-modifier-border);border-radius:4px" } });
    const table = wrap.createEl("table");
    const thead = table.createEl("thead").createEl("tr");
    ds.columns.forEach((c) => thead.createEl("th", { text: c }));
    const tbody = table.createEl("tbody");
    ds.rows.slice(0, 500).forEach((r) => {
      const tr = tbody.createEl("tr");
      r.forEach((v) => tr.createEl("td", { text: String(v) }));
    });
    const exportRow = container.createDiv({ attr: { style: "display:flex;gap:4px;margin:6px 0" } });
    exportRow.createEl("button", { text: "\u5BFC\u51FA CSV" }).addEventListener("click", () => this.exportData(ds, "csv"));
    exportRow.createEl("button", { text: "\u5BFC\u51FA JSON" }).addEventListener("click", () => this.exportData(ds, "json"));
  }
  renderChart(container, ds) {
    const cfgRow = container.createDiv({ attr: { style: "display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:8px;font-size:12px" } });
    cfgRow.createSpan({ text: "\u56FE\u8868:", attr: { style: "font-weight:600" } });
    const typeSel = cfgRow.createEl("select");
    ["bar", "line", "area", "pie", "scatter"].forEach((t) => typeSel.createEl("option", { value: t, text: { bar: "\u67F1\u72B6\u56FE", line: "\u6298\u7EBF\u56FE", area: "\u9762\u79EF\u56FE", pie: "\u997C\u56FE", scatter: "\u6563\u70B9\u56FE" }[t] || t }));
    cfgRow.createSpan({ text: "X:", attr: { style: "font-weight:600;margin-left:8px" } });
    const xSel = cfgRow.createEl("select");
    ds.columns.forEach((c) => xSel.createEl("option", { value: c, text: c }));
    cfgRow.createSpan({ text: "Y:", attr: { style: "font-weight:600;margin-left:8px" } });
    const ySel = cfgRow.createEl("select");
    ds.columns.forEach((c) => ySel.createEl("option", { value: c, text: c }));
    const chartContainer = container.createDiv({ attr: { style: "width:100%;height:280px;border:1px solid var(--background-modifier-border);border-radius:4px" } });
    const loadChart = () => {
      const xCol = xSel.value, yCol = ySel.value, type = typeSel.value;
      if (!xCol || !yCol) return;
      const xIdx = ds.columns.indexOf(xCol), yIdx = ds.columns.indexOf(yCol);
      if (xIdx < 0 || yIdx < 0) return;
      const labels = ds.rows.map((r) => r[xIdx]);
      const values = ds.rows.map((r) => Number(r[yIdx]) || 0);
      this.drawECharts(chartContainer, labels, values, type, xCol, yCol);
    };
    typeSel.addEventListener("change", loadChart);
    xSel.addEventListener("change", loadChart);
    ySel.addEventListener("change", loadChart);
    loadChart();
  }
  drawECharts(container, labels, values, type, xLabel, yLabel) {
    if (!window.echarts) {
      container.createEl("p", { text: "\u52A0\u8F7D ECharts \u4E2D..." });
      const script = container.doc.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/echarts@5.5.0/dist/echarts.min.js";
      script.onload = () => this.drawECharts(container, labels, values, type, xLabel, yLabel);
      container.doc.head.appendChild(script);
      return;
    }
    container.empty();
    if (labels.length === 0) {
      container.createEl("p", { text: "\u65E0\u6570\u636E" });
      return;
    }
    const chartDom = container.createDiv({ attr: { style: "width:100%;height:100%" } });
    const myChart = window.echarts.init(chartDom);
    let option;
    if (type === "pie") {
      option = {
        tooltip: { trigger: "item" },
        series: [{ type: "pie", radius: "50%", data: labels.map((l, i) => ({ name: l, value: values[i] })), emphasis: { itemStyle: { shadowBlur: 10, shadowOffsetX: 0, shadowColor: "rgba(0,0,0,0.5)" } } }]
      };
    } else {
      const isArea = type === "area";
      const chartType = isArea ? "line" : type;
      option = {
        tooltip: { trigger: "axis" },
        xAxis: { type: "category", data: labels, name: xLabel, axisLabel: { rotate: labels.length > 10 ? 45 : 0 } },
        yAxis: { type: "value", name: yLabel },
        series: [{ type: chartType, data: values, areaStyle: isArea ? {} : void 0, smooth: true, itemStyle: { color: "#6C63FF" } }],
        grid: { left: "10%", right: "5%", bottom: "15%", containLabel: true }
      };
    }
    myChart.setOption(option);
    const observer = new ResizeObserver(() => myChart.resize());
    observer.observe(chartDom);
  }
  async exportData(ds, format) {
    let content;
    let ext;
    if (format === "csv") {
      content = ds.columns.join(",") + "\n" + ds.rows.map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(",")).join("\n");
      ext = "csv";
    } else {
      const jsonData = ds.rows.map((r) => {
        const obj = {};
        ds.columns.forEach((c, i) => obj[c] = r[i]);
        return obj;
      });
      content = JSON.stringify(jsonData, null, 2);
      ext = "json";
    }
    const fileName = ds.name.replace(/[\\/:*?"<>|]/g, "_") + "." + ext;
    try {
      await this.app.vault.create(fileName, content);
      new import_obsidian.Notice("\u5DF2\u5BFC\u51FA: " + fileName);
    } catch (e) {
      const existing = this.app.vault.getAbstractFileByPath(fileName);
      if (existing instanceof import_obsidian.TFile) {
        await this.app.vault.modify(existing, content);
        new import_obsidian.Notice("\u5DF2\u66F4\u65B0: " + fileName);
      } else {
        new import_obsidian.Notice("\u5BFC\u51FA\u5931\u8D25: " + e.message);
      }
    }
  }
};
var BiSettingTab = class extends import_obsidian.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    __publicField(this, "plugin");
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl("h2", { text: "Obsidian BI \u8BBE\u7F6E" });
    containerEl.createEl("p", { text: "\u5F53\u524D\u6570\u636E\u96C6: " + this.plugin.settings.datasets.length + " \u4E2A", attr: { style: "color:var(--text-muted)" } });
    this.plugin.settings.datasets.forEach((ds) => {
      const item = containerEl.createDiv({ attr: { style: "display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--background-modifier-border)" } });
      item.createSpan({ text: ds.name + " (" + ds.columns.length + "\u5217 x " + ds.rows.length + "\u884C)" });
      const delBtn = item.createEl("button", { text: "\u5220\u9664", attr: { style: "color:var(--text-error)" } });
      delBtn.addEventListener("click", () => {
        this.plugin.removeDataset(ds.id);
        this.display();
      });
    });
  }
};
module.exports = ObsidianBiPlugin;
