import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { supabase } from "./supabase";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(price: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(price).replace("NGN", "₦");
}

// --- Original Link Generators (Restored to fix Vite errors) ---

export function getWhatsAppLink(productName: string, price: number) {
  const message = `Hi, I want to order ${productName} (${formatPrice(price)})`;
  return `https://wa.me/2349052145715?text=${encodeURIComponent(message)}`;
}

export function getWhatsAppCartLink(items: { name: string; price: number; quantity: number }[], total: number) {
  const itemSummary = items.map(i => `- ${i.name} (${i.quantity}x) @ ${formatPrice(i.price)}`).join("\n");
  const message = `Hi, I want to place an order:\n\n${itemSummary}\n\nTotal: ${formatPrice(total)}`;
  return `https://wa.me/2349052145715?text=${encodeURIComponent(message)}`;
}

// --- New Tracking Handlers ---

let isRedirectingToWhatsApp = false;

export async function handleWhatsAppOrder(productName: string, price: number) {
  if (isRedirectingToWhatsApp) return;
  isRedirectingToWhatsApp = true;
  setTimeout(() => { isRedirectingToWhatsApp = false; }, 2000);

  window.location.href = getWhatsAppLink(productName, price);
}

export async function handleWhatsAppCartCheckout(items: { name: string; price: number; quantity: number }[], total: number) {
  if (isRedirectingToWhatsApp) return;
  isRedirectingToWhatsApp = true;
  setTimeout(() => { isRedirectingToWhatsApp = false; }, 2000);

  window.location.href = getWhatsAppCartLink(items, total);
}