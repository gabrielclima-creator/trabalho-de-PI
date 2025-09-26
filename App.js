import React, { Component } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Alert, ScrollView, Modal, FlatList, TextInput, Image, Dimensions, Linking } from 'react-native';

const { width } = Dimensions.get('window');

// --- Imagens ---
const xTudoImage = require('./assets/images/x-tudo.jpg');
const xBaconImage = require('./assets/images/x-tudo.jpg');
const xSaladaImage = require('./assets/images/x-tudo.jpg');
const hamburgerImage = require('./assets/images/x-tudo.jpg');
const logoCristal = require('./assets/images/logo.png'); // <-- Adicione o arquivo da sua logo aqui

// --- Componente: Modal de Endereço (Classe) ---
class AddressModal extends Component {
  constructor(props) {
    super(props);
    this.state = {
      rua: '',
      bairro: '',
      ponto_de_referencia: '',
      numero: '',
    };
  }

  handleSave = () => {
    const { rua, bairro, numero } = this.state;
    if (!rua || !bairro || !numero) {
      Alert.alert('Atenção', 'Por favor, preencha a rua, bairro e número.');
      return;
    }
    this.props.onSaveAddress(this.state);
    this.props.onClose();
  };

  render() {
    const { isVisible, onClose } = this.props;
    const { rua, bairro, numero, ponto_de_referencia } = this.state;

    return (
      <Modal visible={isVisible} animationType="slide" transparent={true} onRequestClose={onClose}>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Endereço de Entrega</Text>
            <TextInput style={styles.input} placeholder="Rua" value={rua} onChangeText={text => this.setState({ rua: text })} />
            <TextInput style={styles.input} placeholder="Bairro" value={bairro} onChangeText={text => this.setState({ bairro: text })} />
            <TextInput style={styles.input} placeholder="Número" value={numero} onChangeText={text => this.setState({ numero: text })} keyboardType="numeric" />
            <TextInput style={styles.input} placeholder="Ponto de Referência" value={ponto_de_referencia} onChangeText={text => this.setState({ ponto_de_referencia: text })} />
            <View style={styles.modalButtonContainer}>
              <TouchableOpacity style={styles.modalButton} onPress={onClose}>
                <Text style={styles.modalButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalButton, styles.modalSaveButton]} onPress={this.handleSave}>
                <Text style={[styles.modalButtonText, styles.modalButtonTextWhite]}>SALVAR</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  }
}

// --- Componente: Modal de Ingredientes (Classe) ---
class IngredientModal extends Component {
  constructor(props) {
    super(props);
    this.state = {
      selectedAdditions: props.item?.selectedAdditions || [],
      selectedRemovals: props.item?.selectedRemovals || [],
    };
  }

  componentDidUpdate(prevProps) {
    if (prevProps.item !== this.props.item) {
      this.setState({
        selectedAdditions: this.props.item?.selectedAdditions || [],
        selectedRemovals: this.props.item?.selectedRemovals || [],
      });
    }
  }

  handleSelect = (ingredient, type) => {
    this.setState(prevState => {
      const currentSelection = type === 'add' ? prevState.selectedAdditions : prevState.selectedRemovals;
      const isSelected = currentSelection.find(i => i.id === ingredient.id);
      const newSelection = isSelected
        ? currentSelection.filter(i => i.id !== ingredient.id)
        : [...currentSelection, ingredient];
      
      return {
        [type === 'add' ? 'selectedAdditions' : 'selectedRemovals']: newSelection
      };
    });
  };

  handleSave = () => {
    const { onSave, item, onClose } = this.props;
    onSave({ ...item, selectedAdditions: this.state.selectedAdditions, selectedRemovals: this.state.selectedRemovals });
    onClose();
  };

  render() {
    const { isVisible, onClose, item, extraIngredients } = this.props;
    const { selectedAdditions, selectedRemovals } = this.state;
    const itemIngredients = item?.ingredients || [];

    return (
      <Modal visible={isVisible} animationType="slide" transparent={true} onRequestClose={onClose}>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Personalizar {item?.name}</Text>
            <Text style={styles.modalTip}>Caso não queira adicionar ou remover, é só apertar salvar.</Text>
            
            <Text style={styles.subTitle}>Adicionais</Text>
            <FlatList
              data={extraIngredients}
              keyExtractor={i => i.id}
              renderItem={({ item: i }) => (
                <TouchableOpacity style={styles.modalItem} onPress={() => this.handleSelect(i, 'add')}>
                  <Text style={styles.modalItemText}>{i.name}</Text>
                  <Text style={styles.modalItemPrice}>+{i.price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</Text>
                  <View style={[
                    styles.checkbox,
                    selectedAdditions.find(ing => ing.id === i.id) && styles.checkboxSelected,
                  ]} />
                </TouchableOpacity>
              )}
            />

            <Text style={[styles.subTitle, { marginTop: 15 }]}>Remover Ingredientes</Text>
            <FlatList
              data={itemIngredients}
              keyExtractor={i => i.id}
              renderItem={({ item: i }) => (
                <TouchableOpacity style={styles.modalItem} onPress={() => this.handleSelect(i, 'remove')}>
                  <Text style={styles.modalItemText}>{i.name}</Text>
                  <View style={[
                    styles.checkbox,
                    selectedRemovals.find(ing => ing.id === i.id) && styles.checkboxSelected,
                  ]} />
                </TouchableOpacity>
              )}
            />

            <View style={styles.modalButtonContainer}>
              <TouchableOpacity style={styles.modalButton} onPress={onClose}>
                <Text style={styles.modalButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalButton, styles.modalSaveButton]} onPress={this.handleSave}>
                <Text style={[styles.modalButtonText, styles.modalButtonTextWhite]}>Salvar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  }
}

// --- Componente: Tela de Resumo do Pedido (Classe) ---
class OrderSummaryScreen extends Component {
  constructor(props) {
    super(props);
    this.state = {
      deliveryOption: null,
      deliveryFee: 0,
      address: null,
      isAddressModalVisible: false,
      paymentOption: null,
      cashAmount: '',
    };
    this.PIX_KEY = '';
    this.finalizar = '🍔';
  }

  handleDeliveryOption = (option) => {
    this.setState({ deliveryOption: option }, () => {
      if (option === 'entregar') {
        this.setState({ deliveryFee: 4.00, isAddressModalVisible: true });
      } else {
        this.setState({ deliveryFee: 0, address: null });
      }
    });
  };

  handleSaveAddress = (newAddress) => {
    this.setState({ address: newAddress });
  };

  handleFinishOrder = () => {
    const { deliveryOption, deliveryFee, address, paymentOption, cashAmount } = this.state;
    const { selectedItems, total, onResetApp } = this.props;

    if (!deliveryOption) {
      Alert.alert('Atenção', 'Por favor, escolha uma opção: Retirar ou Entregar.');
      return;
    }
    if (deliveryOption === 'entregar' && !address) {
      Alert.alert('Atenção', 'Por favor, preencha o endereço de entrega.');
      return;
    }
    if (!paymentOption) {
      Alert.alert('Atenção', 'Por favor, escolha uma forma de pagamento.');
      return;
    }

    const numericTotal = parseFloat(total.replace('R$', '').replace(',', '.'));
    const finalTotal = numericTotal + deliveryFee;

    // 1. Formatar a mensagem do pedido
    let orderMessage = "🍔 *NOVO PEDIDO!*\n\n";
    orderMessage += "*Itens do Pedido:*\n";
    selectedItems.forEach(item => {
      orderMessage += `- ${item.name}\n`;
      if (item.selectedAdditions.length > 0) {
        orderMessage += `   + Adicionais: ${item.selectedAdditions.map(add => add.name).join(', ')}\n`;
      }
      if (item.selectedRemovals.length > 0) {
        orderMessage += `   - Remover: ${item.selectedRemovals.map(rem => rem.name).join(', ')}\n`;
      }
    });

    orderMessage += `\n*Subtotal:* ${total}\n`;
    if (deliveryFee > 0) {
      orderMessage += `*Taxa de Entrega:* +${deliveryFee.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}\n`;
    }
    orderMessage += `*Total Final:* ${finalTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}\n`;
    orderMessage += `*Forma de Pagamento:* ${paymentOption.charAt(0).toUpperCase() + paymentOption.slice(1)}\n`;

    if (paymentOption === 'dinheiro') {
      const numericCash = parseFloat(cashAmount.replace(',', '.'));
      if (isNaN(numericCash) || numericCash < finalTotal) {
        Alert.alert('Atenção', 'O valor em dinheiro deve ser maior ou igual ao total do pedido.');
        return;
      }
      orderMessage += `*Valor em Dinheiro:* R$ ${(cashAmount).replace('.', ',')}\n`;
      orderMessage += `*Troco:* R$ ${(numericCash - finalTotal).toFixed(2).replace('.', ',')}\n`;
    } else if (paymentOption === 'pix') {
      orderMessage += `*Chave PIX:* ${this.PIX_KEY}\n`;
    }

    orderMessage += `\n*Opção de Recebimento:* ${deliveryOption === 'entregar' ? 'Entrega' : 'Retirada'}\n`;

    if (deliveryOption === 'entregar' && address) {
      orderMessage += `*Endereço:* ${address.rua}, ${address.numero} - ${address.bairro}\n`;
      if (address.ponto_de_referencia) {
        orderMessage += `*Ponto de Ref.:* ${address.ponto_de_referencia}\n`;
      }
    }

    // 2. Criar a URL do WhatsApp e abrir
    const establishmentNumber = ''; // <-- SUBSTITUA PELO NÚMERO DO ESTABELECIMENTO
    const encodedMessage = encodeURIComponent(orderMessage);
    const whatsappUrl = `whatsapp://send?phone=${establishmentNumber}&text=${encodedMessage}`;

    Linking.openURL(whatsappUrl)
      .then(() => {
        Alert.alert("Pedido Enviado", "Seu pedido foi enviado para o WhatsApp do estabelecimento!");
        onResetApp();
      })
      .catch(err => {
        console.error('Erro ao abrir o WhatsApp', err);
        Alert.alert("Erro", "O aplicativo WhatsApp não está instalado no seu dispositivo.");
      });
  };

  render() {
    const { selectedItems, total, onBack } = this.props;
    const { deliveryOption, deliveryFee, address, isAddressModalVisible, paymentOption, cashAmount } = this.state;
    const numericTotal = parseFloat(total.replace('R$', '').replace(',', '.'));
    const finalTotal = numericTotal + deliveryFee;

    return (
      <View style={styles.summaryContainer}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Text style={styles.backButtonText}>{'<'}</Text>
        </TouchableOpacity>
        <Text style={styles.summaryTitle}>Seu Pedido</Text>
        <ScrollView style={styles.summaryList}>
          {selectedItems.map((item, index) => (
            <View key={index} style={styles.summaryItem}>
              <View>
                <Text style={styles.summaryItemName}>{item.name}</Text>
                {item.selectedAdditions.length > 0 && (
                  <Text style={styles.summaryDetailText}>
                    Acréscimos: {item.selectedAdditions.map(add => add.name).join(', ')}
                  </Text>
                )}
                {item.selectedRemovals.length > 0 && (
                  <Text style={styles.summaryDetailText}>
                    Remover: {item.selectedRemovals.map(rem => rem.name).join(', ')}
                  </Text>
                )}
              </View>
              <Text style={styles.summaryItemPrice}>
                {((item.price) + item.selectedAdditions.reduce((sum, ing) => sum + ing.price, 0)).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </Text>
            </View>
          ))}
        </ScrollView>
        <View style={styles.summaryTotal}>
          <Text style={styles.totalText}>Subtotal:</Text>
          <Text style={styles.totalValue}>{total}</Text>
        </View>
        {deliveryFee > 0 && (
          <View style={styles.deliveryFeeRow}>
            <Text style={styles.feeText}>Taxa de Entrega:</Text>
            <Text style={styles.feeValue}>+{deliveryFee.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</Text>
          </View>
        )}
        <View style={styles.finalTotal}>
          <Text style={styles.finalTotalText}>Total Final:</Text>
          <Text style={styles.finalTotalValue}>
            {finalTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
          </Text>
        </View>
        {address && (
          <View style={styles.addressDisplay}>
            <Text style={styles.addressText}>Entrega em: {address.rua}, {address.numero} - {address.bairro}</Text>
          </View>
        )}
        <Text style={styles.optionTitle}>Como deseja receber seu pedido?</Text>
        <View style={styles.deliveryOptionsContainer}>
          <TouchableOpacity style={[styles.deliveryButton, deliveryOption === 'retirar' && styles.deliveryButtonSelected]} onPress={() => this.handleDeliveryOption('retirar')}>
            <Text style={[styles.deliveryButtonText, deliveryOption === 'retirar' && styles.deliveryButtonTextSelected]}>Retirar</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.deliveryButton, deliveryOption === 'entregar' && styles.deliveryButtonSelected]} onPress={() => this.handleDeliveryOption('entregar')}>
            <Text style={[styles.deliveryButtonText, deliveryOption === 'entregar' && styles.deliveryButtonTextSelected]}>Entregar</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.optionTitle}>Forma de Pagamento</Text>
        <View style={styles.paymentOptionsContainer}>
          <TouchableOpacity style={[styles.paymentButton, paymentOption === 'cartao' && styles.paymentButtonSelected]} onPress={() => this.setState({ paymentOption: 'cartao' })}>
            <Text style={[styles.paymentButtonText, paymentOption === 'cartao' && styles.paymentButtonTextSelected]}>Cartão</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.paymentButton, paymentOption === 'dinheiro' && styles.paymentButtonSelected]} onPress={() => this.setState({ paymentOption: 'dinheiro' })}>
            <Text style={[styles.paymentButtonText, paymentOption === 'dinheiro' && styles.paymentButtonTextSelected]}>Dinheiro</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.paymentButton, paymentOption === 'pix' && styles.paymentButtonSelected]} onPress={() => this.setState({ paymentOption: 'pix' })}>
            <Text style={[styles.paymentButtonText, paymentOption === 'pix' && styles.paymentButtonTextSelected]}>Pix</Text>
          </TouchableOpacity>
        </View>
        {paymentOption === 'dinheiro' && (
          <View style={styles.cashInputContainer}>
            <Text style={styles.cashInputLabel}>Valor em dinheiro:</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: 50,00"
              value={cashAmount}
              onChangeText={text => this.setState({ cashAmount: text.replace(',', '.') })}
              keyboardType="numeric"
            />
          </View>
        )}
        {paymentOption === 'pix' && (
          <View style={styles.pixKeyContainer}>
            <Text style={styles.pixKeyLabel}>Chave Pix:</Text>
            <Text style={styles.pixKeyValue}>{this.PIX_KEY}</Text>
          </View>
        )}
        <TouchableOpacity style={styles.finishOrderButton} onPress={this.handleFinishOrder}>
          <Text style={styles.finishOrderButtonText}>Finalizar Pedido</Text>
         <Text style={styles.pixKeyValue}>{this.finalizar}</Text>
        </TouchableOpacity>
        <AddressModal
          isVisible={isAddressModalVisible}
          onClose={() => this.setState({ isAddressModalVisible: false })}
          onSaveAddress={this.handleSaveAddress}
        />
      </View>
    );
  }
}

// --- Componente: Tela do Menu (Classe) ---
class MenuScreen extends Component {
  constructor(props) {
    super(props);
    this.state = {
      menuItems: [
        { id: '1', name: 'x-burguer', price: 17.00, category: 'lanche', ingredients: [{ id: 'i1', name: 'hamburgue' }, { id: 'i2', name: 'mussarela' }] },
        { id: '2', name: 'x-salada', price: 19.00, category: 'lanche', ingredients: [{ id: 'i1', name: 'hamburgue' }, { id: 'i2', name: 'mussarela' }, { id: 'i3', name: 'alface' }, { id: 'i4', name: 'tomate' }] },
        { id: '3', name: 'X-Bacon', price: 23.00, category: 'lanche', ingredients: [{ id: 'i1', name: 'hamburgue' }, { id: 'i2', name: 'mussarela' }, { id: 'i3', name: 'alface' }, { id: 'i4', name: 'tomate' }, { id: 'i5', name: 'bacon' }] },
        { id: '4', name: 'x-egg', price: 18.00, category: 'lanche', ingredients: [{ id: 'i1', name: 'hamburgue' }, { id: 'i2', name: 'mussarela' }, { id: 'i3', name: 'alface' }, { id: 'i4', name: 'tomate' }, { id: 'i9', name: 'ovo' }] },
        { id: '5', name: 'x-calabreça', price: 18.00, category: 'lanche', ingredients: [{ id: 'i1', name: 'hamburgue' }, { id: 'i2', name: 'mussarela' }, { id: 'i3', name: 'alface' }, { id: 'i4', name: 'tomate' }, { id: 'i6', name: 'calabreça' }] },
        { id: '6', name: 'x-egg bacon', price: 18.00, category: 'lanche', ingredients: [{ id: 'i1', name: 'hamburgue' }, { id: 'i2', name: 'mussarela' }, { id: 'i3', name: 'alface' }, { id: 'i4', name: 'tomate' }, { id: 'i5', name: 'bacon' }, { id: 'i9', name: 'ovo' }] },
        { id: '7', name: 'X-Tudo', price: 25.00, category: 'lanche', ingredients: [{ id: 'i1', name: 'hamburgue' }, { id: 'i2', name: 'mussarela' }, { id: 'i3', name: 'alface' }, { id: 'i4', name: 'tomate' }, { id: 'i5', name: 'bacon' }, { id: 'i6', name: 'calabreça' }, { id: 'i7', name: 'presunto' }, { id: 'i8', name: 'milho' }, { id: 'i9', name: 'ovo' }] },
        { id: '8', name: 'X-frango', price: 17.00, category: 'lanche', ingredients: [{ id: 'i10', name: 'frango' }, { id: 'i2', name: 'mussarela' }] },
        { id: '9', name: 'x-frango salada', price: 19.00, category: 'lanche', ingredients: [{ id: 'i10', name: 'frango' }, { id: 'i2', name: 'mussarela' }, { id: 'i3', name: 'alface' }, { id: 'i4', name: 'tomate' }] },
        { id: '10', name: 'X-frango Bacon', price: 23.00, category: 'lanche', ingredients: [{ id: 'i10', name: 'frango' }, { id: 'i2', name: 'mussarela' }, { id: 'i3', name: 'alface' }, { id: 'i4', name: 'tomate' }, { id: 'i5', name: 'bacon' }] },
        { id: '11', name: 'x-frango egg', price: 18.00, category: 'lanche', ingredients: [{ id: 'i10', name: 'frango' }, { id: 'i2', name: 'mussarela' }, { id: 'i3', name: 'alface' }, { id: 'i4', name: 'tomate' }, { id: 'i9', name: 'ovo' }] },
        { id: '12', name: 'x-frango calabreça', price: 18.00, category: 'lanche', ingredients: [{ id: 'i10', name: 'frango' }, { id: 'i2', name: 'mussarela' }, { id: 'i3', name: 'alface' }, { id: 'i4', name: 'tomate' }, { id: 'i6', name: 'calabreça' }] },
        { id: '13', name: 'x-frango egg bacon', price: 18.00, category: 'lanche', ingredients: [{ id: 'i10', name: 'frango' }, { id: 'i2', name: 'mussarela' }, { id: 'i3', name: 'alface' }, { id: 'i4', name: 'tomate' }, { id: 'i5', name: 'bacon' }, { id: 'i9', name: 'ovo' }] },
        { id: '14', name: 'X-frango Tudo', price: 25.00, category: 'lanche', ingredients: [{ id: 'i10', name: 'frango' }, { id: 'i2', name: 'mussarela' }, { id: 'i3', name: 'alface' }, { id: 'i4', name: 'tomate' }, { id: 'i5', name: 'bacon' }, { id: 'i6', name: 'calabreça' }, { id: 'i7', name: 'presunto' }, { id: 'i8', name: 'milho' }, { id: 'i9', name: 'ovo' }] },
        { id: '15', name: 'X-churrasco', price: 17.00, category: 'lanche', ingredients: [{ id: 'i11', name: 'churrasco' }, { id: 'i2', name: 'mussarela' }] },
        { id: '16', name: 'x-churrasco salada', price: 19.00, category: 'lanche', ingredients: [{ id: 'i11', name: 'churrasco' }, { id: 'i2', name: 'mussarela' }, { id: 'i3', name: 'alface' }, { id: 'i4', name: 'tomate' }] },
        { id: '17', name: 'X-churrasco Bacon', price: 23.00, category: 'lanche', ingredients: [{ id: 'i11', name: 'churrasco' }, { id: 'i2', name: 'mussarela' }, { id: 'i3', name: 'alface' }, { id: 'i4', name: 'tomate' }, { id: 'i5', name: 'bacon' }] },
        { id: '18', name: 'x-churrasco egg', price: 18.00, category: 'lanche', ingredients: [{ id: 'i11', name: 'churrasco' }, { id: 'i2', name: 'mussarela' }, { id: 'i3', name: 'alface' }, { id: 'i4', name: 'tomate' }, { id: 'i9', name: 'ovo' }] },
        { id: '19', name: 'x-churrasco calabreça', price: 18.00, category: 'lanche', ingredients: [{ id: 'i11', name: 'churrasco' }, { id: 'i2', name: 'mussarela' }, { id: 'i3', name: 'alface' }, { id: 'i4', name: 'tomate' }, { id: 'i6', name: 'calabreça' }] },
        { id: '20', name: 'x-churrasco egg bacon', price: 18.00, category: 'lanche', ingredients: [{ id: 'i11', name: 'churrasco' }, { id: 'i2', name: 'mussarela' }, { id: 'i3', name: 'alface' }, { id: 'i4', name: 'tomate' }, { id: 'i5', name: 'bacon' }, { id: 'i9', name: 'ovo' }] },
        { id: '21', name: 'X-churrasco Tudo', price: 25.00, category: 'lanche', ingredients: [{ id: 'i11', name: 'churrasco' }, { id: 'i2', name: 'mussarela' }, { id: 'i3', name: 'alface' }, { id: 'i4', name: 'tomate' }, { id: 'i5', name: 'bacon' }, { id: 'i6', name: 'calabreça' }, { id: 'i7', name: 'presunto' }, { id: 'i8', name: 'milho' }, { id: 'i9', name: 'ovo' }] },
        { id: '22', name: 'X-burgue', price: 17.00, category: 'lanche', ingredients: [{ id: 'i12', name: 'hamburguer artesanal' }, { id: 'i2', name: 'mussarela' }] },
        { id: '23', name: 'x-salada', price: 19.00, category: 'lanche', ingredients: [{ id: 'i12', name: 'hamburguer artesanal' }, { id: 'i2', name: 'mussarela' }, { id: 'i3', name: 'alface' }, { id: 'i4', name: 'tomate' }] },
        { id: '24', name: 'X-Bacon', price: 23.00, category: 'lanche', ingredients: [{ id: 'i12', name: 'hamburguer artesanal' }, { id: 'i2', name: 'mussarela' }, { id: 'i3', name: 'alface' }, { id: 'i4', name: 'tomate' }, { id: 'i5', name: 'bacon' }] },
        { id: '25', name: 'x-egg', price: 18.00, category: 'lanche', ingredients: [{ id: 'i12', name: 'hamburguer artesanal' }, { id: 'i2', name: 'mussarela' }, { id: 'i3', name: 'alface' }, { id: 'i4', name: 'tomate' }, { id: 'i9', name: 'ovo' }] },
        { id: '26', name: 'x-calabreça', price: 18.00, category: 'lanche', ingredients: [{ id: 'i12', name: 'hamburguer artesanal' }, { id: 'i2', name: 'mussarela' }, { id: 'i3', name: 'alface' }, { id: 'i4', name: 'tomate' }, { id: 'i6', name: 'calabreça' }] },
        { id: '27', name: 'x-egg bacon', price: 18.00, category: 'lanche', ingredients: [{ id: 'i12', name: 'hamburguer artesanal' }, { id: 'i2', name: 'mussarela' }, { id: 'i3', name: 'alface' }, { id: 'i4', name: 'tomate' }, { id: 'i5', name: 'bacon' }, { id: 'i9', name: 'ovo' }] },
        { id: '28', name: 'X-Tudo', price: 25.00, category: 'lanche', ingredients: [{ id: 'i12', name: 'hamburguer artesanal' }, { id: 'i2', name: 'mussarela' }, { id: 'i3', name: 'alface' }, { id: 'i4', name: 'tomate' }, { id: 'i5', name: 'bacon' }, { id: 'i6', name: 'calabreça' }, { id: 'i7', name: 'presunto' }, { id: 'i8', name: 'milho' }, { id: 'i9', name: 'ovo' }] },
        { id: '29', name: 'x-tradicional', price: 18.00, category: 'lanche', ingredients: [{ id: 'i13', name: 'salsicha' }, { id: 'i14', name: 'catupiry' }, { id: 'i15', name: 'ketchup' }, { id: 'i16', name: 'maionese caseira' }, { id: 'i17', name: 'pimenta caseira' }, { id: 'i18', name: 'mostarda' }, { id: 'i8', name: 'milho' }, { id: 'i19', name: 'batapalha' }] },
        { id: '30', name: 'x-prensado', price: 18.00, category: 'lanche', ingredients: [{ id: 'i13', name: 'salsicha' }, { id: 'i2', name: 'mussarela' }, { id: 'i15', name: 'ketchup' }, { id: 'i16', name: 'maionese caseira' }, { id: 'i17', name: 'pimenta caseira' }, { id: 'i18', name: 'mostarda' }, { id: 'i8', name: 'milho' }, { id: 'i19', name: 'batapalha' }] },
        { id: '31', name: 'x-paulistano', price: 18.00, category: 'lanche', ingredients: [{ id: 'i13', name: 'salsicha' }, { id: 'i2', name: 'mussarela' }, { id: 'i15', name: 'ketchup' }, { id: 'i16', name: 'maionese caseira' }, { id: 'i17', name: 'pimenta caseira' }, { id: 'i18', name: 'mostarda' }, { id: 'i8', name: 'milho' }, { id: 'i19', name: 'batapalha' }, { id: 'i9', name: 'ovo' }] },
        { id: '32', name: 'x-cowboy', price: 18.00, category: 'lanche', ingredients: [{ id: 'i13', name: 'salsicha' }, { id: 'i2', name: 'mussarela' }, { id: 'i15', name: 'ketchup' }, { id: 'i16', name: 'maionese caseira' }, { id: 'i17', name: 'pimenta caseira' }, { id: 'i18', name: 'mostarda' }, { id: 'i8', name: 'milho' }, { id: 'i19', name: 'batapalha' }, { id: 'i9', name: 'ovo' }, { id: 'i3', name: 'alface' }, { id: 'i4', name: 'tomate' }, { id: 'i5', name: 'bacon' }] },
        { id: '33', name: 'x-misto', price: 18.00, category: 'lanche', ingredients: [{ id: 'i7', name: 'presunto' }, { id: 'i2', name: 'mussarela' }] },
        { id: '34', name: 'x-americano', price: 18.00, category: 'lanche', ingredients: [{ id: 'i7', name: 'presunto' }, { id: 'i2', name: 'mussarela' }, { id: 'i3', name: 'alface' }, { id: 'i4', name: 'tomate' }, { id: 'i9', name: 'ovo' }] },
        { id: '35', name: 'Coca-Cola', price: 7.00, category: 'bebida', ingredients: [] },
        { id: '36', name: 'Guaraná', price: 7.00, category: 'bebida', ingredients: [] },
        { id: '37', name: 'Pepsi', price: 7.00, category: 'bebida', ingredients: [] },
        { id: '38', name: 'Suco Natural', price: 6.00, category: 'bebida', ingredients: [] },
      ],
      cartItems: [],
      isModalVisible: false,
      currentModalItem: null,
      activeBanner: 0,
    };
    this.scrollViewRef = React.createRef();
    this.extraIngredients = [
      { id: 'e1', name: 'batata palha', price: 2.00 },
      { id: 'e2', name: 'milho', price: 2.00 },
      { id: 'e3', name: 'salsicha', price: 2.00 },
      { id: 'e4', name: 'catupiry', price: 3.00 },
      { id: 'e5', name: 'Ovo', price: 3.00 },
      { id: 'e6', name: 'hamburgue industrializado', price: 5.00 },
      { id: 'e7', name: 'carne bovina', price: 8.00 },
      { id: 'e8', name: 'carne de frango', price: 8.00 },
      { id: 'e9', name: 'hamburguer artesanal', price: 8.00 },
    ];
    this.banners = [
      { id: '1', title: '', image: xTudoImage },
      { id: '2', title: '', image: xBaconImage },
      { id: '3', title: '', image: xSaladaImage },
      { id: '4', title: '', image: hamburgerImage },
    ];
  }

  componentDidMount() {
    this.timer = setInterval(() => {
      this.setState(prevState => {
        const nextIndex = (prevState.activeBanner + 1) % this.banners.length;
        if (this.scrollViewRef.current) {
          this.scrollViewRef.current.scrollTo({ x: nextIndex * width, animated: true });
        }
        return { activeBanner: nextIndex };
      });
    }, 3000);
  }

  componentWillUnmount() {
    clearInterval(this.timer);
  }

  onScroll = (event) => {
    const slideSize = event.nativeEvent.layoutMeasurement.width;
    const index = Math.floor(event.nativeEvent.contentOffset.x / slideSize);
    this.setState({ activeBanner: index });
  };

  handleOpenModal = (item) => {
    // Cria uma cópia do item para customização no modal, com uniqueId para identificação no carrinho
    const customizedItem = { 
      ...item, 
      uniqueId: Date.now(),
      selectedAdditions: [],
      selectedRemovals: []
    };
    this.setState({
      currentModalItem: customizedItem,
      isModalVisible: true,
    });
  };

  handleSaveCustomization = (customizedItem) => {
    this.setState(prevState => ({
      cartItems: [...prevState.cartItems, customizedItem],
      isModalVisible: false,
      currentModalItem: null,
    }), () => {
        Alert.alert(
          "Item Adicionado!",
          `O lanche ${customizedItem.name} foi adicionado ao seu carrinho.`
        );
    });
  };

  handleRemoveItemFromCart = (uniqueId) => {
    this.setState(prevState => ({
      cartItems: prevState.cartItems.filter(item => item.uniqueId !== uniqueId)
    }));
  };

  handleContinuePress = () => {
    const { cartItems } = this.state;
    const { onContinue } = this.props;

    const hasLanche = cartItems.some(item => item.category === 'lanche');
    const hasBebida = cartItems.some(item => item.category === 'bebida');

    if (cartItems.length === 0) {
      Alert.alert('Atenção', 'Selecione pelo menos um item para continuar!');
      return;
    }

    if (hasBebida && !hasLanche) {
      Alert.alert('Atenção', 'O pedido só pode ser finalizado com um lanche no carrinho.');
      return;
    }

    const total = cartItems.reduce((sum, item) => {
      const additionPrice = item.selectedAdditions.reduce((addSum, ing) => addSum + ing.price, 0);
      return sum + item.price + additionPrice;
    }, 0);

    const formattedTotal = total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    onContinue(cartItems, formattedTotal);
  };

  render() {
    const { menuItems, isModalVisible, currentModalItem, activeBanner, cartItems } = this.state;

    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Image source={logoCristal} style={styles.logo} resizeMode="contain" />
          {/* --- NOVO: Botão de carrinho com balão de notificação --- */}
          <TouchableOpacity 
            style={styles.cartButton} 
            onPress={this.handleContinuePress}
          >
            <Text style={styles.cartIcon}>🛒</Text>
            {cartItems.length > 0 && (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{cartItems.length}</Text>
              </View>
            )}
          </TouchableOpacity>
          {/* --- FIM DO NOVO CÓDIGO --- */}
        </View>
        <View style={styles.bannerWrapper}>
          <ScrollView
            ref={this.scrollViewRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={this.onScroll}
            scrollEventThrottle={16}
          >
            {this.banners.map(banner => (
              <View key={banner.id} style={styles.bannerItem}>
                <Image source={banner.image} style={styles.bannerImage} resizeMode="cover" />
                <Text style={styles.bannerTitle}>{banner.title}</Text>
              </View>
            ))}
          </ScrollView>
          <View style={styles.paginationDots}>
            {this.banners.map((_, index) => (
              <View key={index} style={[styles.dot, index === activeBanner && styles.activeDot]} />
            ))}
          </View>
        </View>
        <Text style={styles.menuTitle}>Nosso Cardápio</Text>
        <ScrollView style={styles.menuList}>
          {menuItems.map(item => (
            <View key={item.id} style={styles.menuBubble}>
              <View style={styles.menuHeader}>
                <View style={styles.menuInfo}>
                  <Text style={styles.menuItemName}>{item.name}</Text>
                  <Text style={styles.menuItemPrice}>{item.price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</Text>
                  <Text style={styles.itemIngredients}>
                    {item.ingredients.map(i => i.name).join(', ')}
                  </Text>
                </View>
              </View>
              <TouchableOpacity style={styles.addToCartButton} onPress={() => this.handleOpenModal(item)}>
                <Text style={styles.addToCartButtonText}>Adicionar ao Carrinho</Text>
              </TouchableOpacity>
            </View>
          ))}
          {cartItems.length > 0 && (
            <View style={styles.cartSummaryContainer}>
              <Text style={styles.cartSummaryTitle}>Seu Carrinho:</Text>
              {cartItems.map(item => (
                <View key={item.uniqueId} style={styles.cartItem}>
                  <View style={styles.cartItemText}>
                    <Text>{item.name}</Text>
                    {item.selectedAdditions.length > 0 && (
                      <Text style={styles.cartItemDetails}>
                        Acréscimos: {item.selectedAdditions.map(a => a.name).join(', ')}
                      </Text>
                    )}
                    {item.selectedRemovals.length > 0 && (
                      <Text style={styles.cartItemDetails}>
                        Remover: {item.selectedRemovals.map(r => r.name).join(', ')}
                      </Text>
                    )}
                  </View>
                  <View style={styles.cartItemButtons}>
                    <TouchableOpacity style={[styles.editButton, styles.removeButton]} onPress={() => this.handleRemoveItemFromCart(item.uniqueId)}>
                      <Text style={styles.editButtonText}>X</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
        {cartItems.length > 0 && (
          <TouchableOpacity style={styles.continueButton} onPress={this.handleContinuePress}>
            <Text style={styles.continueButtonText}>Continuar</Text>
          </TouchableOpacity>
        )}
        <IngredientModal
          isVisible={isModalVisible}
          onClose={() => this.setState({ isModalVisible: false, currentModalItem: null })}
          item={currentModalItem}
          extraIngredients={this.extraIngredients}
          onSave={this.handleSaveCustomization}
        />
      </View>
    );
  }
}

// --- Componente Principal (Classe) ---
export default class App extends Component {
  constructor(props) {
    super(props);
    this.state = {
      currentScreen: 'menu',
      selectedItems: [],
      totalPrice: '',
    };
  }

  goToSummary = (items, total) => {
    this.setState({
      selectedItems: items,
      totalPrice: total,
      currentScreen: 'summary',
    });
  };

  goToMenu = () => {
    this.setState({
      currentScreen: 'menu',
      selectedItems: [],
      totalPrice: '',
    });
  };

  render() {
    const { currentScreen, selectedItems, totalPrice } = this.state;

    if (currentScreen === 'menu') {
      return <MenuScreen onContinue={this.goToSummary} />;
    } else if (currentScreen === 'summary') {
      return <OrderSummaryScreen selectedItems={selectedItems} total={totalPrice} onBack={this.goToMenu} onResetApp={this.goToMenu} />;
    } else {
      return <Text>Carregando...</Text>;
    }
  }
}

// --- Estilos ---
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    paddingTop: 40,
    paddingBottom: 10,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: '70%',
    height: 100,
  },
  // --- NOVOS ESTILOS DO CARRINHO ---
  cartButton: {
    position: 'absolute',
    top: 40,
    right: 20,
    padding: 10,
    zIndex: 10,
  },
  cartIcon: {
    fontSize: 30,
  },
  cartBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: 'red',
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cartBadgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  // --- FIM DOS NOVOS ESTILOS ---
  bannerWrapper: {
    height: 180,
    width: '100%',
    position: 'relative',
  },
  bannerItem: {
    width,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bannerImage: {
    width: '100%',
    height: '100%',
  },
  bannerTitle: {
    position: 'absolute',
    bottom: 20,
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: -1, height: 1 },
    textShadowRadius: 10,
  },
  paginationDots: {
    position: 'absolute',
    bottom: 10,
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    marginHorizontal: 4,
  },
  activeDot: {
    backgroundColor: '#fff',
  },
  menuTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    padding: 15,
    color: '#333',
  },
  menuList: {
    flex: 1,
  },
  menuBubble: {
    backgroundColor: '#fff',
    borderRadius: 10,
    marginHorizontal: 15,
    marginBottom: 10,
    padding: 15,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.41,
  },
  menuHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  menuInfo: {
    flex: 1,
    marginRight: 10,
  },
  menuItemName: {
    fontSize: 18,
    fontWeight: 'bold',
    textTransform: 'capitalize',
  },
  menuItemPrice: {
    fontSize: 16,
    color: '#555',
    fontWeight: '600',
  },
  itemIngredients: {
    fontSize: 12,
    color: '#888',
    marginTop: 5,
    fontStyle: 'italic',
  },
  addToCartButton: {
    backgroundColor: '#ff6347',
    padding: 10,
    borderRadius: 5,
    alignItems: 'center',
    marginTop: 10,
  },
  addToCartButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  continueButton: {
    backgroundColor: '#ff6347',
    padding: 15,
    borderRadius: 10,
    margin: 15,
    alignItems: 'center',
    elevation: 3,
  },
  continueButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  summaryContainer: {
    flex: 1,
    padding: 15,
    backgroundColor: '#f5f5f5',
  },
  backButton: {
    position: 'absolute',
    top: 30,
    left: 15,
    zIndex: 10,
    padding: 10,
  },
  backButtonText: {
    fontSize: 24,
    color: '#ff6347',
  },
  summaryTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    marginTop: 20,
  },
  summaryList: {
    flex: 1,
  },
  summaryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    elevation: 2,
  },
  summaryItemName: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  summaryDetailText: {
    fontSize: 12,
    color: '#666',
  },
  summaryItemPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ff6347',
  },
  summaryTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#ddd',
    marginTop: 10,
  },
  totalText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ff6347',
  },
  deliveryFeeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
  },
  feeText: {
    fontSize: 16,
    color: '#666',
  },
  feeValue: {
    fontSize: 16,
    color: '#ff6347',
  },
  finalTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 15,
    borderTopWidth: 2,
    borderTopColor: '#ff6347',
  },
  finalTotalText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  finalTotalValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ff6347',
  },
  addressDisplay: {
    backgroundColor: '#fff',
    padding: 10,
    borderRadius: 8,
    marginTop: 10,
  },
  addressText: {
    fontSize: 14,
    color: '#555',
  },
  optionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 20,
    marginBottom: 10,
    color: '#333',
  },
  deliveryOptionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  deliveryButton: {
    flex: 1,
    padding: 15,
    borderRadius: 8,
    marginHorizontal: 5,
    backgroundColor: '#ddd',
    alignItems: 'center',
  },
  deliveryButtonSelected: {
    backgroundColor: '#ff6347',
  },
  deliveryButtonText: {
    fontSize: 16,
    color: '#333',
  },
  deliveryButtonTextSelected: {
    color: '#fff',
    fontWeight: 'bold',
  },
  paymentOptionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    flexWrap: 'wrap',
  },
  paymentButton: {
    padding: 12,
    borderRadius: 8,
    margin: 5,
    backgroundColor: '#ddd',
    alignItems: 'center',
    minWidth: 100,
  },
  paymentButtonSelected: {
    backgroundColor: '#ff6347',
  },
  paymentButtonText: {
    fontSize: 16,
    color: '#333',
  },
  paymentButtonTextSelected: {
    color: '#fff',
    fontWeight: 'bold',
  },
  cashInputContainer: {
    marginTop: 15,
  },
  cashInputLabel: {
    fontSize: 16,
    marginBottom: 5,
    color: '#333',
  },
  pixKeyContainer: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    marginTop: 15,
    alignItems: 'center',
  },
  pixKeyLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#333',
  },
  pixKeyValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ff6347',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 10,
    width: '85%',
    elevation: 5,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  modalTip: {
    fontSize: 14,
    color: '#666',
    marginBottom: 10,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 10,
    borderRadius: 5,
    marginBottom: 10,
  },
  modalButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 10,
  },
  modalButton: {
    flex: 1,
    padding: 12,
    borderRadius: 5,
    alignItems: 'center',
    marginHorizontal: 5,
    backgroundColor: '#ddd',
  },
  modalSaveButton: {
    backgroundColor: '#ff6347',
  },
  modalButtonText: {
    fontWeight: 'bold',
    color: '#333',
  },
  modalButtonTextWhite: {
    color: '#fff',
  },
  subTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  modalItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalItemText: {
    flex: 1,
    fontSize: 16,
  },
  modalItemPrice: {
    fontSize: 14,
    color: '#666',
    marginRight: 10,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderColor: '#ff6347',
    borderRadius: 5,
  },
  checkboxSelected: {
    backgroundColor: '#ff6347',
  },
  cartSummaryContainer: {
    backgroundColor: '#fff',
    borderRadius: 10,
    marginHorizontal: 15,
    marginBottom: 10,
    padding: 15,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.41,
  },
  cartSummaryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  cartItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    paddingBottom: 5,
  },
  cartItemText: {
    flex: 1,
  },
  cartItemDetails: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
  },
  cartItemButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 10,
  },
  editButton: {
    backgroundColor: '#ddd',
    padding: 5,
    borderRadius: 5,
    marginLeft: 5,
  },
  editButtonText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  removeButton: {
    backgroundColor: '#fdd',
  },
});