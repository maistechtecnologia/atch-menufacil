import { TriggerNode } from './TriggerNode';
import { SendMessageNode } from './SendMessageNode';
import { SendMediaNode } from './SendMediaNode';
import { SendMenuLinkNode } from './SendMenuLinkNode';
import { DelayNode } from './DelayNode';
import { WaitInputNode } from './WaitInputNode';
import { ConditionNode } from './ConditionNode';
import { CheckHoursNode } from './CheckHoursNode';
import { CheckCustomerNode } from './CheckCustomerNode';
import { LookupOrderNode } from './LookupOrderNode';
import { TransferHumanNode } from './TransferHumanNode';
import { SendMenuNode } from './SendMenuNode';
import { SendPaymentNode } from './SendPaymentNode';
import { CheckPaymentMethodNode } from './CheckPaymentMethodNode';

export {
  TriggerNode,
  SendMessageNode,
  SendMediaNode,
  SendMenuLinkNode,
  SendMenuNode,
  SendPaymentNode,
  CheckPaymentMethodNode,
  DelayNode,
  WaitInputNode,
  ConditionNode,
  CheckHoursNode,
  CheckCustomerNode,
  LookupOrderNode,
  TransferHumanNode,
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const nodeTypes: Record<string, any> = {
  trigger: TriggerNode,
  sendMessage: SendMessageNode,
  sendMedia: SendMediaNode,
  sendMenuLink: SendMenuLinkNode,
  sendMenu: SendMenuNode,
  sendPayment: SendPaymentNode,
  checkPaymentMethod: CheckPaymentMethodNode,
  delay: DelayNode,
  waitInput: WaitInputNode,
  condition: ConditionNode,
  checkHours: CheckHoursNode,
  checkCustomer: CheckCustomerNode,
  lookupOrder: LookupOrderNode,
  transferHuman: TransferHumanNode,
};
