/* ══════════════════════════════════════════════════════════
   ESTOQUE DE QUARTOS DA VILLA
   É só editar este arquivo quando uma reserva fechar:
   aumente "reservados" na categoria e publique de novo.
   O site recalcula sozinho o que sobrou.
   Fonte: 07_Planejamento/planejamento-casamento.md
   ══════════════════════════════════════════════════════════ */
window.MP_QUARTOS = {
  // ✏️ ATENÇÃO: o convite em PDF diz 30/09/2026, que já passou.
  //    Coloquem aqui a nova data de prioridade (formato AAAA-MM-DD).
  prioridadeAte: '2027-03-31',

  contato: {
    nome: 'Elaine',
    papel: 'Central de Reservas da Villa',
    whatsapp: ''          // ✏️ só números com DDI e DDD, ex.: '5582999999999'
  },

  pagamento: 'PIX com 10% de desconto ou cartão em até 10x sem juros',
  periodo: 'Sex 12 a Seg 15 de novembro de 2027 · 3 diárias · café da manhã incluso',
  extras: 'Cama extra: adulto +60% da tarifa, criança +30%.',

  // total = quartos dessa categoria · reservados = já fechados (o dos noivos já conta)
  categorias: [
    { nome: 'Compact',           total: 2, reservados: 0, pessoas: '2 adultos', pix: 2424.60, cartao: 2694.00 },
    { nome: 'Standard Térreo',   total: 2, reservados: 0, pessoas: '2 adultos', pix: 4973.40, cartao: 5526.00 },
    { nome: 'Standard Superior', total: 4, reservados: 0, pessoas: '2 adultos', pix: 5319.00, cartao: 5910.00 },
    { nome: 'Comfort',           total: 2, reservados: 0, pessoas: '2 adultos', pix: 6051.60, cartao: 6724.00 },
    { nome: 'Deluxe Família',    total: 2, reservados: 0, pessoas: '2 adultos', pix: 7173.90, cartao: 7971.00 },
    { nome: 'Deluxe',            total: 2, reservados: 1, pessoas: '2 adultos', pix: 8672.40, cartao: 9636.00, noivos: 1 }
  ]
};
