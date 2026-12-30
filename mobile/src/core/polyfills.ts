// En Android el motor de la app no separa los miles de los importes grandes (BigInt).
if (BigInt(1000).toLocaleString("es-AR") !== "1.000")
  // eslint-disable-next-line no-extend-native
  BigInt.prototype.toLocaleString = function () {
    return this.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")
  }
