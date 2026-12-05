// Retirada 05-dic-2026: «Ventas por vendedora» lee la copia infoplus_ventas (RPC ventas_vendedora_detalle), una sola fuente.
// La versión que consultaba Info Plus aparte quedó en el historial de git (commit «Ventas por vendedora desde Info Plus»).
Deno.serve(() => new Response(JSON.stringify({ ok: false, error: "Retirada." }), { status: 410, headers: { "Content-Type": "application/json" } }));
