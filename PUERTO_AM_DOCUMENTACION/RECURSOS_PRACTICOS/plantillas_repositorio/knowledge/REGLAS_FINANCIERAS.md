# REGLAS FINANCIERAS (borrador para validar con Viridiana)
1. Un movimiento bancario concilia con una venta/factura si coinciden monto exacto (±0.00),
   fecha dentro de la ventana definida y referencia cuando exista.
2. Diferencias de comisión (NetPay/AMEX) se registran como partida separada, nunca se absorben.
3. Todo movimiento sin conciliar va a la lista de excepciones para revisión humana.
4. La IA puede sugerir categoría; la categoría final requiere regla o confirmación humana.
5. Los cálculos deben ser reproducibles: misma entrada → mismo resultado.
> PENDIENTE: ventana de fechas, catálogo de categorías y tratamiento de propinas.
