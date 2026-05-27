const AppConfig = {
  storageKey: "laporan-keuangan-transactions-v1",
  maxAmount: 999999999999,
  maxNoteLength: 180,
  deleteKeyword: "HAPUS"
};

const State = {
  transactions: [],
  storageCorrupt: false,
  filters: {
    search: "",
    type: "all"
  }
};

const Dom = {
  form: document.querySelector("#transactionForm"),
  reportMonth: document.querySelector("#reportMonth"),
  transactionDate: document.querySelector("#transactionDate"),
  amount: document.querySelector("#amount"),
  note: document.querySelector("#note"),
  editingId: document.querySelector("#editingId"),
  submitButton: document.querySelector("#submitButton"),
  transactionTable: document.querySelector("#transactionTable"),
  emptyState: document.querySelector("#emptyState"),
  totalIncome: document.querySelector("#totalIncome"),
  totalExpense: document.querySelector("#totalExpense"),
  netTotal: document.querySelector("#netTotal"),
  resultLabel: document.querySelector("#resultLabel"),
  resultCard: document.querySelector("#resultCard"),
  healthPanel: document.querySelector(".health-panel"),
  healthTitle: document.querySelector("#healthTitle"),
  healthDescription: document.querySelector("#healthDescription"),
  expenseRatioLabel: document.querySelector("#expenseRatioLabel"),
  marginLabel: document.querySelector("#marginLabel"),
  resetButton: document.querySelector("#resetButton"),
  exportCsvButton: document.querySelector("#exportCsvButton"),
  backupJsonButton: document.querySelector("#backupJsonButton"),
  importJsonInput: document.querySelector("#importJsonInput"),
  recoveryImport: document.querySelector("#recoveryImport"),
  recoveryPanel: document.querySelector("#recoveryPanel"),
  clearFormButton: document.querySelector("#clearFormButton"),
  searchInput: document.querySelector("#searchInput"),
  typeFilter: document.querySelector("#typeFilter"),
  resultCount: document.querySelector("#resultCount"),
  noteCounter: document.querySelector("#noteCounter"),
  dateError: document.querySelector("#dateError"),
  amountError: document.querySelector("#amountError"),
  noteError: document.querySelector("#noteError"),
  deleteModal: document.querySelector("#deleteModal"),
  deleteConfirmInput: document.querySelector("#deleteConfirmInput"),
  deleteConfirmError: document.querySelector("#deleteConfirmError"),
  cancelDeleteButton: document.querySelector("#cancelDeleteButton"),
  confirmDeleteButton: document.querySelector("#confirmDeleteButton")
};

const Formatter = {
  currency: new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }),

  integer: new Intl.NumberFormat("id-ID"),

  today() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  },

  currentMonth() {
    return this.today().slice(0, 7);
  },

  date(value) {
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric"
    }).format(new Date(`${value}T00:00:00`));
  },

  amount(value) {
    return this.currency.format(value);
  },

  inputAmount(value) {
    const digits = String(value).replace(/\D/g, "");
    if (!digits) return "";
    return this.integer.format(Number(digits.slice(0, 12)));
  },

  fileStamp() {
    const now = new Date();
    const date = now.toISOString().slice(0, 10);
    const time = now.toTimeString().slice(0, 8).replaceAll(":", "");
    return `${date}-${time}`;
  }
};

const Storage = {
  load() {
    const raw = localStorage.getItem(AppConfig.storageKey);
    if (!raw) return [];

    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new Error("Format data bukan array.");
      return parsed.filter(Validator.isValidStoredTransaction);
    } catch {
      State.storageCorrupt = true;
      return [];
    }
  },

  save(transactions) {
    localStorage.setItem(AppConfig.storageKey, JSON.stringify(transactions));
    State.storageCorrupt = false;
  },

  clear() {
    localStorage.removeItem(AppConfig.storageKey);
    State.storageCorrupt = false;
  }
};

const Validator = {
  isValidStoredTransaction(item) {
    return Boolean(
      item &&
      typeof item.id === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(item.date) &&
      ["income", "expense"].includes(item.type) &&
      Number.isInteger(item.amount) &&
      item.amount > 0 &&
      item.amount <= AppConfig.maxAmount &&
      typeof item.note === "string" &&
      item.note.trim().length > 0 &&
      item.note.trim().length <= AppConfig.maxNoteLength
    );
  },

  getAmountNumber() {
    const digits = Dom.amount.value.replace(/\D/g, "");
    return digits ? Number(digits) : 0;
  },

  clearErrors() {
    Dom.dateError.textContent = "";
    Dom.amountError.textContent = "";
    Dom.noteError.textContent = "";
  },

  validateForm() {
    this.clearErrors();

    const date = Dom.transactionDate.value;
    const amount = this.getAmountNumber();
    const note = Dom.note.value.trim();
    let valid = true;

    if (!date) {
      Dom.dateError.textContent = "Tanggal wajib diisi.";
      valid = false;
    }

    if (!Number.isInteger(amount) || amount <= 0) {
      Dom.amountError.textContent = "Nominal harus bilangan bulat positif.";
      valid = false;
    } else if (amount > AppConfig.maxAmount) {
      Dom.amountError.textContent = `Nominal maksimal ${Formatter.amount(AppConfig.maxAmount)}.`;
      valid = false;
    }

    if (note.length === 0) {
      Dom.noteError.textContent = "Catatan tidak boleh kosong atau hanya spasi.";
      valid = false;
    } else if (note.length > AppConfig.maxNoteLength) {
      Dom.noteError.textContent = `Catatan maksimal ${AppConfig.maxNoteLength} karakter.`;
      valid = false;
    }

    return { valid, date, amount, note };
  }
};

const Transactions = {
  createId() {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  },

  selectedType() {
    return new FormData(Dom.form).get("transactionType");
  },

  upsert(payload) {
    const existingId = Dom.editingId.value;
    const existing = State.transactions.find((item) => item.id === existingId);
    const transaction = {
      id: existingId || this.createId(),
      date: payload.date,
      type: this.selectedType(),
      amount: payload.amount,
      note: payload.note,
      createdAt: existing?.createdAt || Date.now(),
      updatedAt: Date.now()
    };

    if (existingId) {
      State.transactions = State.transactions.map((item) => item.id === existingId ? transaction : item);
    } else {
      State.transactions.push(transaction);
    }

    Storage.save(State.transactions);
    Dom.reportMonth.value = transaction.date.slice(0, 7);
  },

  deleteOne(id) {
    State.transactions = State.transactions.filter((item) => item.id !== id);
    Storage.save(State.transactions);
  },

  deleteAll() {
    State.transactions = [];
    Storage.clear();
  },

  monthItems() {
    return State.transactions.filter((item) => item.date.startsWith(Dom.reportMonth.value));
  },

  visibleItems() {
    const query = State.filters.search.trim().toLowerCase();
    return this.monthItems()
      .filter((item) => State.filters.type === "all" || item.type === State.filters.type)
      .filter((item) => !query || item.note.toLowerCase().includes(query))
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  }
};

const FileTools = {
  download(filename, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },

  exportBackupJson() {
    const backup = {
      app: "laporan-keuangan-web",
      version: 1,
      exportedAt: new Date().toISOString(),
      transactions: State.transactions
    };
    this.download(
      `backup-laporan-keuangan-${Formatter.fileStamp()}.json`,
      JSON.stringify(backup, null, 2),
      "application/json;charset=utf-8"
    );
  },

  escapeCsvCell(value) {
    const text = String(value);
    const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
    return `"${safe.replaceAll('"', '""')}"`;
  },

  exportCsv() {
    const header = ["Tanggal", "Jenis", "Catatan", "Nominal"];
    const rows = Transactions.visibleItems().map((item) => [
      item.date,
      item.type === "income" ? "Uang masuk" : "Uang keluar",
      item.note,
      item.type === "income" ? item.amount : -item.amount
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((cell) => this.escapeCsvCell(cell)).join(","))
      .join("\n");

    this.download(
      `laporan-keuangan-${Dom.reportMonth.value}.csv`,
      csv,
      "text/csv;charset=utf-8"
    );
  },

  async importJson(file) {
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const imported = Array.isArray(parsed) ? parsed : parsed.transactions;

      if (!Array.isArray(imported)) {
        throw new Error("File backup tidak berisi daftar transaksi.");
      }

      const cleanTransactions = imported.map((item) => ({
        id: String(item.id || Transactions.createId()),
        date: String(item.date || ""),
        type: item.type,
        amount: Number(item.amount),
        note: String(item.note || "").trim(),
        createdAt: Number(item.createdAt) || Date.now(),
        updatedAt: Number(item.updatedAt) || Date.now()
      })).filter(Validator.isValidStoredTransaction);

      if (cleanTransactions.length === 0 && imported.length > 0) {
        throw new Error("Tidak ada transaksi valid di file backup.");
      }

      State.transactions = cleanTransactions;
      Storage.save(State.transactions);
      Dom.recoveryPanel.hidden = true;
      UI.resetForm();
      UI.render();
      alert("Import JSON berhasil.");
    } catch (error) {
      alert(`Import gagal: ${error.message}`);
    }
  }
};

const UI = {
  resetForm() {
    Dom.form.reset();
    Dom.editingId.value = "";
    Dom.transactionDate.value = Formatter.today();
    Dom.amount.value = "";
    Dom.note.value = "";
    document.querySelector("#typeIncome").checked = true;
    Dom.submitButton.textContent = "Simpan transaksi";
    Validator.clearErrors();
    this.updateNoteCounter();
  },

  updateNoteCounter() {
    Dom.noteCounter.textContent = `${Dom.note.value.length}/${AppConfig.maxNoteLength}`;
  },

  renderRecovery() {
    Dom.recoveryPanel.hidden = !State.storageCorrupt;
    Dom.submitButton.disabled = State.storageCorrupt;
  },

  renderSummary() {
    const monthlyTransactions = Transactions.monthItems();
    const income = monthlyTransactions
      .filter((item) => item.type === "income")
      .reduce((sum, item) => sum + item.amount, 0);
    const expense = monthlyTransactions
      .filter((item) => item.type === "expense")
      .reduce((sum, item) => sum + item.amount, 0);
    const net = income - expense;

    Dom.totalIncome.textContent = Formatter.amount(income);
    Dom.totalExpense.textContent = Formatter.amount(expense);
    Dom.netTotal.textContent = Formatter.amount(net);

    Dom.resultCard.classList.remove("is-profit", "is-loss");
    if (monthlyTransactions.length === 0) {
      Dom.resultLabel.textContent = "Belum ada transaksi";
    } else if (net > 0) {
      Dom.resultCard.classList.add("is-profit");
      Dom.resultLabel.textContent = "Laba";
    } else if (net < 0) {
      Dom.resultCard.classList.add("is-loss");
      Dom.resultLabel.textContent = "Rugi";
    } else {
      Dom.resultLabel.textContent = "Impas";
    }

    this.renderHealth({ monthlyTransactions, income, expense, net });
  },

  renderHealth({ monthlyTransactions, income, expense, net }) {
    const expenseRatio = income > 0 ? Math.round((expense / income) * 100) : 0;
    const margin = income > 0 ? Math.round((net / income) * 100) : 0;

    Dom.expenseRatioLabel.textContent = `Rasio pengeluaran: ${expenseRatio}%`;
    Dom.marginLabel.textContent = `Margin laba: ${margin}%`;
    Dom.resultCard.classList.remove("is-profit", "is-loss");
    Dom.healthPanel.classList.remove("is-good", "is-warning", "is-bad");

    if (monthlyTransactions.length === 0) {
      Dom.healthTitle.textContent = "Belum ada data keuangan";
      Dom.healthDescription.textContent = "Masukkan transaksi uang masuk dan uang keluar agar aplikasi bisa membaca kondisi keuangan bulan ini.";
      return;
    }

    if (income === 0 && expense > 0) {
      Dom.healthPanel.classList.add("is-bad");
      Dom.resultCard.classList.add("is-loss");
      Dom.healthTitle.textContent = "Kesehatan keuangan buruk";
      Dom.healthDescription.textContent = `Bulan ini belum ada uang masuk, tetapi sudah ada uang keluar sebesar ${Formatter.amount(expense)}. Artinya kas sedang terkuras dan perlu segera ada pemasukan atau pengeluaran dihentikan sementara.`;
      return;
    }

    if (net < 0) {
      Dom.healthPanel.classList.add("is-bad");
      Dom.resultCard.classList.add("is-loss");
      Dom.healthTitle.textContent = "Kesehatan keuangan buruk";
      Dom.healthDescription.textContent = `Pengeluaran lebih besar dari pemasukan. Selisih kerugian bulan ini ${Formatter.amount(Math.abs(net))}, artinya setiap ${Formatter.amount(income)} pemasukan belum cukup menutup biaya. Kurangi pengeluaran terbesar atau tambah pemasukan.`;
      return;
    }

    if (net === 0) {
      Dom.healthPanel.classList.add("is-warning");
      Dom.healthTitle.textContent = "Kesehatan keuangan impas";
      Dom.healthDescription.textContent = `Pemasukan dan pengeluaran sama besar. Angkanya tidak rugi, tetapi belum ada sisa kas untuk tabungan, modal bulan depan, atau dana darurat.`;
      return;
    }

    if (expenseRatio <= 60 && margin >= 40) {
      Dom.healthPanel.classList.add("is-good");
      Dom.resultCard.classList.add("is-profit");
      Dom.healthTitle.textContent = "Kesehatan keuangan sehat";
      Dom.healthDescription.textContent = `Bulan ini laba ${Formatter.amount(net)} dengan margin ${margin}%. Pengeluaran hanya ${expenseRatio}% dari pemasukan, jadi kondisi kas relatif aman dan masih ada ruang untuk tabungan atau modal usaha.`;
      return;
    }

    if (expenseRatio <= 85) {
      Dom.healthPanel.classList.add("is-warning");
      Dom.resultCard.classList.add("is-profit");
      Dom.healthTitle.textContent = "Kesehatan keuangan cukup, tapi perlu dijaga";
      Dom.healthDescription.textContent = `Bulan ini masih laba ${Formatter.amount(net)}, tetapi ${expenseRatio}% pemasukan sudah terpakai untuk pengeluaran. Artinya untung ada, namun ruang aman belum terlalu besar.`;
      return;
    }

    Dom.healthPanel.classList.add("is-warning");
    Dom.resultCard.classList.add("is-profit");
    Dom.healthTitle.textContent = "Kesehatan keuangan rawan";
    Dom.healthDescription.textContent = `Bulan ini masih laba ${Formatter.amount(net)}, tetapi pengeluaran mencapai ${expenseRatio}% dari pemasukan. Angka ini rawan karena sedikit kenaikan biaya bisa membuat bulan berikutnya rugi.`;
  },

  makeCell(label, content, className = "") {
    const cell = document.createElement("td");
    cell.dataset.label = label;
    if (className) cell.className = className;

    if (content instanceof Node) {
      cell.appendChild(content);
    } else {
      cell.textContent = content;
    }

    return cell;
  },

  makeButton(text, action, id, className = "icon-button") {
    const button = document.createElement("button");
    button.className = className;
    button.type = "button";
    button.dataset.action = action;
    button.dataset.id = id;
    button.textContent = text;
    return button;
  },

  renderTable() {
    const visible = Transactions.visibleItems();
    const monthlyCount = Transactions.monthItems().length;

    Dom.transactionTable.innerHTML = "";
    Dom.emptyState.classList.toggle("is-visible", visible.length === 0);
    Dom.resultCount.textContent = `Menampilkan ${visible.length} transaksi bulan ini dari ${monthlyCount} total transaksi.`;

    for (const item of visible) {
      const row = document.createElement("tr");
      const typeText = item.type === "income" ? "Uang masuk" : "Uang keluar";
      const amountClass = item.type === "income" ? "align-right amount-income" : "align-right amount-expense";
      const signedAmount = item.type === "income" ? item.amount : -item.amount;
      const typePill = document.createElement("span");
      const actions = document.createElement("div");

      typePill.className = `type-pill type-${item.type}`;
      typePill.textContent = typeText;
      actions.className = "row-actions";
      actions.append(
        this.makeButton("Edit", "edit", item.id),
        this.makeButton("Hapus", "delete", item.id)
      );

      row.append(
        this.makeCell("Tanggal", Formatter.date(item.date)),
        this.makeCell("Jenis", typePill),
        this.makeCell("Catatan", item.note, "note-cell"),
        this.makeCell("Nominal", Formatter.amount(signedAmount), amountClass),
        this.makeCell("Aksi", actions)
      );
      Dom.transactionTable.appendChild(row);
    }
  },

  render() {
    this.renderRecovery();
    this.renderSummary();
    this.renderTable();
  },

  openDeleteModal() {
    Dom.deleteModal.hidden = false;
    Dom.deleteConfirmInput.value = "";
    Dom.deleteConfirmError.textContent = "";
    Dom.confirmDeleteButton.disabled = true;
    Dom.deleteConfirmInput.focus();
  },

  closeDeleteModal() {
    Dom.deleteModal.hidden = true;
  },

  editTransaction(id) {
    const item = State.transactions.find((transaction) => transaction.id === id);
    if (!item) return;

    Dom.editingId.value = item.id;
    Dom.transactionDate.value = item.date;
    Dom.amount.value = Formatter.inputAmount(item.amount);
    Dom.note.value = item.note;
    document.querySelector(`#type${item.type === "income" ? "Income" : "Expense"}`).checked = true;
    Dom.submitButton.textContent = "Perbarui transaksi";
    this.updateNoteCounter();
    Dom.form.scrollIntoView({ behavior: "smooth", block: "start" });
  }
};

const Events = {
  bind() {
    Dom.form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (State.storageCorrupt) {
        alert("Pulihkan data dari backup JSON terlebih dahulu sebelum menyimpan transaksi baru.");
        return;
      }

      const payload = Validator.validateForm();
      if (!payload.valid) return;

      Transactions.upsert(payload);
      UI.resetForm();
      UI.render();
    });

    Dom.amount.addEventListener("input", () => {
      Dom.amount.value = Formatter.inputAmount(Dom.amount.value);
      Dom.amountError.textContent = "";
    });

    Dom.note.addEventListener("input", () => {
      UI.updateNoteCounter();
      Dom.noteError.textContent = "";
    });

    Dom.transactionDate.addEventListener("input", () => {
      Dom.dateError.textContent = "";
    });

    Dom.transactionTable.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-action]");
      if (!button) return;

      if (button.dataset.action === "edit") {
        UI.editTransaction(button.dataset.id);
      }

      if (button.dataset.action === "delete") {
        Transactions.deleteOne(button.dataset.id);
        UI.render();
      }
    });

    Dom.reportMonth.addEventListener("change", () => UI.render());
    Dom.clearFormButton.addEventListener("click", () => UI.resetForm());
    Dom.exportCsvButton.addEventListener("click", () => FileTools.exportCsv());
    Dom.backupJsonButton.addEventListener("click", () => FileTools.exportBackupJson());
    Dom.importJsonInput.addEventListener("change", async (event) => {
      await FileTools.importJson(event.target.files[0]);
      event.target.value = "";
    });
    Dom.recoveryImport.addEventListener("change", async (event) => {
      await FileTools.importJson(event.target.files[0]);
      event.target.value = "";
    });

    Dom.searchInput.addEventListener("input", () => {
      State.filters.search = Dom.searchInput.value;
      UI.renderTable();
    });

    Dom.typeFilter.addEventListener("change", () => {
      State.filters.type = Dom.typeFilter.value;
      UI.renderTable();
    });

    Dom.resetButton.addEventListener("click", () => UI.openDeleteModal());
    Dom.cancelDeleteButton.addEventListener("click", () => UI.closeDeleteModal());
    Dom.deleteModal.addEventListener("click", (event) => {
      if (event.target === Dom.deleteModal) UI.closeDeleteModal();
    });

    Dom.deleteConfirmInput.addEventListener("input", () => {
      const confirmed = Dom.deleteConfirmInput.value === AppConfig.deleteKeyword;
      Dom.confirmDeleteButton.disabled = !confirmed;
      Dom.deleteConfirmError.textContent = confirmed ? "" : `Ketik ${AppConfig.deleteKeyword} untuk menghapus semua data.`;
    });

    Dom.confirmDeleteButton.addEventListener("click", () => {
      if (Dom.deleteConfirmInput.value !== AppConfig.deleteKeyword) return;
      Transactions.deleteAll();
      UI.closeDeleteModal();
      UI.resetForm();
      UI.render();
    });
  }
};

function boot() {
  State.transactions = Storage.load();
  Dom.reportMonth.value = Formatter.currentMonth();
  UI.resetForm();
  Events.bind();
  UI.render();
}

boot();
