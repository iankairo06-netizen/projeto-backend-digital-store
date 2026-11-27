const { Model, DataTypes } = require('sequelize');
const bcrypt = require('bcrypt');

// Custo do bcrypt: quanto maior, mais lento (e mais difícil de quebrar). 10 é o padrão recomendado.
const SALT_ROUNDS = 10;

class User extends Model {
  static initModel(sequelize) {
    User.init(
      {
        id: {
          type: DataTypes.INTEGER,
          primaryKey: true,
          autoIncrement: true,
        },
        firstname: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        surname: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        email: {
          type: DataTypes.STRING,
          allowNull: false,
          unique: true,
        },
        password: {
          type: DataTypes.STRING,
          allowNull: false,
        },
      },
      {
        sequelize,
        modelName: 'User',
        tableName: 'users',
        timestamps: true,
        underscored: true,
        // Por padrão a senha NUNCA é buscada do banco...
        defaultScope: {
          attributes: { exclude: ['password'] },
        },
        // ...só quando pedimos explicitamente (ex.: no login).
        // Um escopo vazio substitui o defaultScope e traz todas as colunas.
        scopes: {
          withPassword: {},
        },
        hooks: {
          // Hook = função que roda automaticamente antes de salvar.
          // Garante que a senha SEMPRE seja guardada como hash, nunca em texto puro.
          beforeSave: async (user) => {
            if (user.changed('password')) {
              user.password = await bcrypt.hash(user.password, SALT_ROUNDS);
            }
          },
        },
      },
    );
    return User;
  }

  /** Compara a senha digitada com o hash salvo. */
  checkPassword(plainPassword) {
    return bcrypt.compare(plainPassword, this.password);
  }

  /** Formato público do usuário (sem senha e sem datas). */
  toPublicJSON() {
    return {
      id: this.id,
      firstname: this.firstname,
      surname: this.surname,
      email: this.email,
    };
  }
}

module.exports = User;
