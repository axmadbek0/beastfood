import { Keyboard } from 'grammy';

export const MAIN_BUTTONS = {
  MENU: '🍔 Menyu',
  MY_ORDERS: '📦 Buyurtmalarim',
  CONTACT: '📞 Aloqa',
};

export function getMainKeyboard() {
  return new Keyboard()
    .text(MAIN_BUTTONS.MENU)
    .row()
    .text(MAIN_BUTTONS.MY_ORDERS)
    .text(MAIN_BUTTONS.CONTACT)
    .resized();
}
