const departmentSelect = document.querySelector("#departmentId");
const ticketForm = document.querySelector("#ticket-form");
const formMessage = document.querySelector("#form-message");
const ticketsBody = document.querySelector("#tickets-body");
const refreshButton = document.querySelector("#refresh-button");
const apiStatus = document.querySelector("#api-status");

const summaryOpen = document.querySelector("#summary-open");
const summaryInProgress = document.querySelector("#summary-in-progress");
const summaryResolved = document.querySelector("#summary-resolved");

async function requestJson(path, options = {}) {
  const response = await fetch(path, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.error || "Request failed");
  }

  return payload;
}

function formatDate(value) {
  return new Date(value).toLocaleString();
}

function renderStatusOptions(currentStatus) {
  const statuses = [
    { value: "open", label: "Open" },
    { value: "in_progress", label: "In Progress" },
    { value: "resolved", label: "Resolved" },
  ];

  return statuses
    .map(
      (status) =>
        `<option value="${status.value}" ${status.value === currentStatus ? "selected" : ""}>${status.label}</option>`,
    )
    .join("");
}

async function loadDepartments() {
  const departments = await requestJson("/api/departments");

  departmentSelect.innerHTML = departments
    .map(
      (department) =>
        `<option value="${department.id}">${department.name}</option>`,
    )
    .join("");
}

async function loadSummary() {
  const summary = await requestJson("/api/tickets/summary");

  summaryOpen.textContent = summary.open ?? 0;
  summaryInProgress.textContent = summary.in_progress ?? 0;
  summaryResolved.textContent = summary.resolved ?? 0;
}

async function loadTickets() {
  const tickets = await requestJson("/api/tickets");

  ticketsBody.innerHTML = tickets
    .map(
      (ticket) => `
        <tr>
          <td>#${ticket.id}</td>
          <td>
            <strong>${ticket.title}</strong>
            <div class="subtle">${ticket.description || "-"}</div>
          </td>
          <td>${ticket.departmentName}</td>
          <td>${ticket.reporterName}</td>
          <td><span class="priority priority-${ticket.priority}">${ticket.priority}</span></td>
          <td>${ticket.status}</td>
          <td>${formatDate(ticket.createdAt)}</td>
          <td>
            <div class="status-update">
              <select data-ticket-id="${ticket.id}">
                ${renderStatusOptions(ticket.status)}
              </select>
              <button type="button" data-update-ticket="${ticket.id}">Save</button>
            </div>
          </td>
        </tr>
      `,
    )
    .join("");
}

async function loadHealth() {
  try {
    const payload = await requestJson("/health");
    apiStatus.textContent = ` ${payload.ticketCount} tickets`;
    apiStatus.classList.add("ok");
  } catch (error) {
    apiStatus.textContent = "API unavailable";
    apiStatus.classList.remove("ok");
  }
}

async function refreshAll() {
  await Promise.all([loadHealth(), loadSummary(), loadTickets()]);
}

ticketForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  formMessage.textContent = "Saving...";

  const formData = new FormData(ticketForm);

  try {
    await requestJson("/api/tickets", {
      method: "POST",
      body: JSON.stringify({
        title: formData.get("title"),
        reporterName: formData.get("reporterName"),
        description: formData.get("description"),
        priority: formData.get("priority"),
        departmentId: Number(formData.get("departmentId")),
      }),
    });

    ticketForm.reset();
    formMessage.textContent = "Ticket created.";
    await loadSummary();
    await loadTickets();
  } catch (error) {
    formMessage.textContent = error.message;
  }
});

ticketsBody.addEventListener("click", async (event) => {
  const target = event.target;

  if (!(target instanceof HTMLButtonElement)) {
    return;
  }

  const ticketId = target.dataset.updateTicket;
  if (!ticketId) {
    return;
  }

  const select = ticketsBody.querySelector(`select[data-ticket-id="${ticketId}"]`);
  if (!(select instanceof HTMLSelectElement)) {
    return;
  }

  target.disabled = true;

  try {
    await requestJson(`/api/tickets/${ticketId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status: select.value }),
    });

    await loadSummary();
    await loadTickets();
  } catch (error) {
    window.alert(error.message);
  } finally {
    target.disabled = false;
  }
});

refreshButton.addEventListener("click", async () => {
  refreshButton.disabled = true;
  await refreshAll();
  refreshButton.disabled = false;
});

await loadDepartments();
await refreshAll();
