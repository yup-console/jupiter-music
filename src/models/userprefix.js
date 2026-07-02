const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
    return sequelize.define('UserPrefix', {
        userId: {
            type: DataTypes.STRING,
            primaryKey: true,
            allowNull: false,
        },
        prefix: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        oldPrefix: {
            type: DataTypes.STRING,
            allowNull: true,
        },
    }, {
        tableName: 'user_prefixes',
        timestamps: false,
    });
};
