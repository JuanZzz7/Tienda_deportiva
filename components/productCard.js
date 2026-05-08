import { formatCop } from "../utils/formatters.js";

export function productCardTemplate(product) {
  return `
    <article class="card">
      <img src="${product.imagen}" alt="${product.nombre}" />
      <div class="card-content">
        <h3>${product.nombre}</h3>
        <p>${product.descripcion.slice(0, 90)}...</p>
        <p><strong>${formatCop(product.precio)}</strong></p>
        <p>Stock: ${product.stock}</p>
        <button data-action="detail" data-id="${product.id}">Ver detalle</button>
      </div>
    </article>
  `;
}
