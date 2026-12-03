class Empleado {
  #legajo;
  #apellido;
  #email;
  #nombre;
  #comisionMedica;

  constructor(legajo, apellido, email, nombre, comisionMedica) {
    this.#legajo = legajo;
    this.#apellido = apellido;
    this.#email = email;
    this.#nombre = nombre;
    this.#comisionMedica = comisionMedica;
    comisionMedica?.registrarEmpleado(this);
  }

  esTuCM(comisionMedica) {
    return this.#comisionMedica === comisionMedica;
  }

  getCM() {
    return this.#comisionMedica;
  }

  esTuCMI(comisionMedica) {
    return this.esTuCM(comisionMedica);
  }

  getCMI() {
    return this.getCM();
  }

  getApellido() {
    return this.#apellido;
  }

  getEmail() {
    return this.#email;
  }

  getNombre() {
    return this.#nombre;
  }

  getLegajo() {
    return this.#legajo;
  }

  sosCM(comisionMedica) {
    return this.esTuCM(comisionMedica);
  }
}

module.exports = Empleado;
