// SPDX-License-Identifier: AGPL-3.0-or-later
// Note: This could be in a Pinia store.
export const commandPaletteData = [
  {
    id: 1,
    category: "i18n._global.jump_to",
    path: "home",
    iconName: "HOME",
    displayName: "i18n._global.home",
  },

  {
    id: 2,
    category: "i18n._global.jump_to",
    path: "events",
    iconName: "EVENT",
    displayName: "i18n._global.events",
  },
  {
    id: 3,
    category: "i18n._global.jump_to",
    path: "organizations",
    iconName: "ORGANIZATION",
    displayName: "i18n._global.organizations",
  },
  {
    id: 4,
    category: "i18n.constants.command_palette.actions",
    iconName: "EVENT",
    displayName: "i18n._global.create_event",
    action: {
      type: "openModal",
      target: "ModalCreateEvent",
    },
  },
  {
    id: 5,
    category: "i18n.constants.command_palette.actions",
    iconName: "ORGANIZATION",
    displayName: "i18n._global.create_organization",
    action: {
      type: "openModal",
      target: "ModalCreateOrganization",
    },
  },
];
