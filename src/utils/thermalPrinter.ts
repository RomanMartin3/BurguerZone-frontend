import type { KitchenPrintPayload, SentOrder, TicketBannerType } from '../types/pos';
import { formatPrice, PAYMENT_METHOD_LABELS } from './formatters';

const escapeHtml = (text: string): string =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const buildThermalTicketHtml = (
  payload: KitchenPrintPayload,
  overrideBanner?: TicketBannerType
): string => {
  const banner = overrideBanner !== undefined ? overrideBanner : payload.headerBanner;
  const hora = new Date(payload.createdAt).toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const bannerBlock = banner
    ? `<div class="banner">*** ${escapeHtml(banner)} ***</div>`
    : '';

  const customerBlock = payload.customerName
    ? `<div class="meta-row">Cliente: <strong>${escapeHtml(payload.customerName)}</strong></div>`
    : '';

  const itemsHtml = payload.items
    .map((item) => {
      const modifiersHtml =
        item.modifiers.length > 0
          ? `<ul class="mods">${item.modifiers
              .map((mod) => `<li>${escapeHtml(mod)}</li>`)
              .join('')}</ul>`
          : '';
      return `
        <div class="item">
          <div class="item-main">${item.quantity}x ${escapeHtml(item.itemName)}</div>
          ${modifiersHtml}
        </div>
      `;
    })
    .join('');

  const notesBlock =
    payload.kitchenNotes && payload.kitchenNotes.trim().length > 0
      ? `<div class="notes">NOTA: ${escapeHtml(payload.kitchenNotes.trim())}</div>`
      : '';

  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <title>Comanda #${payload.orderNumber}</title>
    <style>
      @page {
        size: 80mm auto;
        margin: 2mm;
      }
      * {
        box-sizing: border-box;
      }
      body {
        width: 76mm;
        margin: 0;
        padding: 2mm 1mm;
        background: #ffffff;
        color: #000000;
        font-family: "Courier New", Courier, monospace;
        font-size: 13px;
        line-height: 1.3;
      }
      .banner {
        text-align: center;
        font-size: 20px;
        font-weight: 700;
        letter-spacing: 1px;
        border: 2px solid #000000;
        padding: 4px 2px;
        margin-bottom: 8px;
      }
      .header {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        border-bottom: 2px solid #000000;
        padding-bottom: 6px;
        margin-bottom: 6px;
      }
      .order-number {
        font-size: 28px;
        font-weight: 700;
      }
      .modality {
        font-size: 22px;
        font-weight: 700;
        text-transform: uppercase;
      }
      .meta {
        border-bottom: 1px dashed #000000;
        padding-bottom: 6px;
        margin-bottom: 8px;
        font-size: 13px;
      }
      .meta-row {
        margin-top: 2px;
      }
      .item {
        margin-bottom: 10px;
      }
      .item-main {
        font-size: 17px;
        font-weight: 700;
      }
      .mods {
        list-style: none;
        margin: 3px 0 0 0;
        padding-left: 16px;
      }
      .mods li {
        font-size: 14px;
        font-weight: 700;
        margin-top: 2px;
      }
      .notes {
        border-top: 2px solid #000000;
        padding-top: 6px;
        margin-top: 10px;
        font-size: 15px;
        font-weight: 700;
      }
    </style>
  </head>
  <body>
    ${bannerBlock}
    <div class="header">
      <span class="order-number">#${payload.orderNumber}</span>
      <span class="modality">${escapeHtml(payload.modality)}</span>
    </div>
    <div class="meta">
      <div>Hora: ${escapeHtml(hora)}</div>
      ${customerBlock}
    </div>
    <div class="items">${itemsHtml}</div>
    ${notesBlock}
  </body>
</html>`;
};

export interface ThermalPrintResult {
  printed: boolean;
  errorMessage?: string;
}

export const printKitchenTicket80mm = (
  payload: KitchenPrintPayload,
  overrideBanner?: TicketBannerType
): ThermalPrintResult => {
  return printHtmlInHiddenFrame(
    buildThermalTicketHtml(payload, overrideBanner),
    `No se imprimió la comanda ${payload.orderNumber}`
  );
};

export const buildCustomerReceiptHtml = (order: SentOrder): string => {
  const fechaHora = new Date(order.createdAt).toLocaleString('es-AR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });

  const cancelledBanner =
    order.status === 'ANULADO'
      ? '<div class="banner">*** ANULADO ***</div>'
      : '';

  const customerBlock = order.customerName
    ? `<div>Cliente: <strong>${escapeHtml(order.customerName)}</strong></div>`
    : '';

  const itemsHtml = order.items
    .map((item) => {
      const modsHtml =
        item.modifiers.length > 0
          ? `<ul class="mods">${item.modifiers
              .map((m) => {
                const extra =
                  m.extraPriceSnapshot > 0
                    ? ` (+${escapeHtml(formatPrice(m.extraPriceSnapshot))})`
                    : '';
                return `<li>${escapeHtml(m.modifierNameSnapshot)}${extra}</li>`;
              })
              .join('')}</ul>`
          : '';
      return `
        <div class="item">
          <div class="item-row">
            <span class="item-name">${item.quantity}x ${escapeHtml(item.itemNameSnapshot)}</span>
            <span class="item-price">${escapeHtml(formatPrice(item.lineTotal))}</span>
          </div>
          ${modsHtml}
        </div>
      `;
    })
    .join('');

  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <title>Comprobante #${order.orderNumber}</title>
    <style>
      @page { size: 80mm auto; margin: 2mm; }
      * { box-sizing: border-box; }
      body {
        width: 76mm;
        margin: 0;
        padding: 2mm 1mm;
        background: #ffffff;
        color: #000000;
        font-family: "Courier New", Courier, monospace;
        font-size: 13px;
        line-height: 1.3;
      }
      .banner {
        text-align: center;
        font-size: 18px;
        font-weight: 700;
        border: 2px solid #000000;
        padding: 4px;
        margin-bottom: 8px;
      }
      .title {
        text-align: center;
        border-bottom: 2px solid #000000;
        padding-bottom: 6px;
        margin-bottom: 8px;
      }
      .brand { font-size: 20px; font-weight: 700; letter-spacing: 1px; }
      .turn { font-size: 26px; font-weight: 700; margin-top: 2px; }
      .meta {
        border-bottom: 1px dashed #000000;
        padding-bottom: 6px;
        margin-bottom: 8px;
      }
      .item { margin-bottom: 8px; }
      .item-row { display: flex; justify-content: space-between; gap: 6px; font-weight: 700; }
      .item-price { white-space: nowrap; }
      .mods { list-style: none; margin: 2px 0 0 0; padding-left: 14px; font-size: 12px; }
      .total-block {
        border-top: 2px solid #000000;
        padding-top: 6px;
        margin-top: 8px;
      }
      .total-row {
        display: flex;
        justify-content: space-between;
        font-size: 18px;
        font-weight: 700;
      }
      .pay-row {
        display: flex;
        justify-content: space-between;
        font-size: 13px;
        margin-top: 4px;
      }
    </style>
  </head>
  <body>
    ${cancelledBanner}
    <div class="title">
      <div class="brand">BURGUER ZONE</div>
      <div class="turn">RETIRO #${order.orderNumber}</div>
    </div>
    <div class="meta">
      <div>Fecha: ${escapeHtml(fechaHora)}</div>
      <div>Modalidad: TAKE AWAY</div>
      ${customerBlock}
    </div>
    <div class="items">${itemsHtml}</div>
    <div class="total-block">
      <div class="total-row">
        <span>TOTAL</span>
        <span>${escapeHtml(formatPrice(order.totalAmount))}</span>
      </div>
      <div class="pay-row">
        <span>Medio de pago</span>
        <span>${escapeHtml(PAYMENT_METHOD_LABELS[order.paymentMethod])}</span>
      </div>
    </div>
  </body>
</html>`;
};

export const printCustomerReceipt80mm = (order: SentOrder): ThermalPrintResult => {
  return printHtmlInHiddenFrame(
    buildCustomerReceiptHtml(order),
    `No se imprimió el comprobante del pedido ${order.orderNumber}`
  );
};

const printHtmlInHiddenFrame = (
  html: string,
  fallbackError: string
): ThermalPrintResult => {
  try {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.setAttribute('aria-hidden', 'true');
    document.body.appendChild(iframe);

    const frameWindow = iframe.contentWindow;
    const frameDoc = iframe.contentDocument ?? frameWindow?.document;

    if (!frameWindow || !frameDoc) {
      document.body.removeChild(iframe);
      return { printed: false, errorMessage: fallbackError };
    }

    frameDoc.open();
    frameDoc.write(html);
    frameDoc.close();

    frameWindow.focus();
    frameWindow.print();

    window.setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 1000);

    return { printed: true };
  } catch {
    return { printed: false, errorMessage: fallbackError };
  }
};
