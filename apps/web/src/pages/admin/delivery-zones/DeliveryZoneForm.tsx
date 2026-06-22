import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { X, MapPin, Clock, DollarSign } from 'lucide-react';
import { useGetDeliveryZoneQuery, useCreateDeliveryZoneMutation, useUpdateDeliveryZoneMutation } from '@/api/adminApi';
import { deliveryZoneSchema, type DeliveryZoneFormData } from '@/schemas/admin/deliveryZoneSchema';
import { useNotify } from '@/hooks/useNotify';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { PriceInput } from '@/components/ui/PriceInput';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { FormCard } from '@/components/ui/FormCard';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { FormPageSkeleton } from '@/components/ui/Skeleton';

export default function DeliveryZoneForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const notify = useNotify();
  const isEditing = !!id;

  const { data: zone, isLoading: isLoadingZone } = useGetDeliveryZoneQuery(id!, { skip: !isEditing });
  const [createZone, { isLoading: isCreating, error: createError }] = useCreateDeliveryZoneMutation();
  const [updateZone, { isLoading: isUpdating, error: updateError }] = useUpdateDeliveryZoneMutation();

  const isSaving = isCreating || isUpdating;
  const error = createError || updateError;

  const [neighborhoodInput, setNeighborhoodInput] = useState('');

  const { control, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<DeliveryZoneFormData>({
    resolver: zodResolver(deliveryZoneSchema),
    defaultValues: {
      name: '',
      fee: 0,
      minDeliveryTime: 0,
      maxDeliveryTime: 0,
      neighborhoods: [],
    },
  });

  const neighborhoods = watch('neighborhoods');

  useEffect(() => {
    if (zone) {
      reset({
        name: zone.name ?? '',
        fee: zone.fee ?? 0,
        minDeliveryTime: zone.minDeliveryTime ?? 0,
        maxDeliveryTime: zone.maxDeliveryTime ?? 0,
        neighborhoods: zone.neighborhoods ?? [],
      });
    }
  }, [zone, reset]);

  const addNeighborhood = () => {
    const trimmed = neighborhoodInput.trim();
    if (!trimmed) return;
    if (neighborhoods.includes(trimmed)) {
      setNeighborhoodInput('');
      return;
    }
    setValue('neighborhoods', [...neighborhoods, trimmed], { shouldValidate: true });
    setNeighborhoodInput('');
  };

  const removeNeighborhood = (index: number) => {
    setValue(
      'neighborhoods',
      neighborhoods.filter((_: string, i: number) => i !== index),
      { shouldValidate: true },
    );
  };

  const handleNeighborhoodKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addNeighborhood();
    }
  };

  const onSubmit = async (data: DeliveryZoneFormData) => {
    try {
      if (isEditing) {
        await updateZone({ id: id!, data }).unwrap();
      } else {
        await createZone(data).unwrap();
      }
      notify.success(isEditing ? 'Zona de entrega atualizada com sucesso!' : 'Zona de entrega criada com sucesso!');
      navigate('/admin/delivery-zones');
    } catch {
      notify.error('Erro ao salvar a zona de entrega. Tente novamente.');
    }
  };

  if (isEditing && isLoadingZone) return <FormPageSkeleton />;

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title={isEditing ? 'Editar Zona de Entrega' : 'Nova Zona de Entrega'}
        backTo="/admin/delivery-zones"
      />

      {!!error && (
        <ErrorAlert
          message="Ocorreu um erro ao salvar a zona de entrega. Tente novamente."
          className="mb-6"
        />
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Basic Info */}
        <FormCard
          footer={
            <>
              <Button
                type="button"
                variant="secondary"
                onClick={() => navigate('/admin/delivery-zones')}
              >
                Cancelar
              </Button>
              <Button type="submit" loading={isSaving}>
                {isEditing ? 'Salvar Alteracoes' : 'Criar Zona'}
              </Button>
            </>
          }
        >
          <div className="flex items-center gap-2 mb-1">
            <MapPin className="w-5 h-5 text-primary" />
            <h2 className="text-base font-semibold text-foreground">Informacoes da Zona</h2>
          </div>
          <p className="text-sm text-muted-foreground mb-5">
            Defina o nome, taxa de entrega e os bairros cobertos por esta zona.
          </p>

          <FormField control={control} name="name" label="Nome" required>
            {(field) => (
              <Input
                {...field}
                placeholder="Ex: Centro, Zona Sul, Bairro Novo..."
              />
            )}
          </FormField>

          <div className="pt-1">
            <div className="flex items-center gap-2 mb-4">
              <DollarSign className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-medium text-foreground">Taxa e Prazo</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <FormField control={control} name="fee" label="Taxa de entrega" required>
                {(field) => (
                  <PriceInput
                    {...field}
                    placeholder="0.00"
                  />
                )}
              </FormField>

              <FormField control={control} name="minDeliveryTime" label="Tempo mínimo (min)" required>
                {(field) => (
                  <Input
                    {...field}
                    type="number"
                    min={1}
                    placeholder="Ex: 20"
                  />
                )}
              </FormField>

              <FormField control={control} name="maxDeliveryTime" label="Tempo máximo (min)" required>
                {(field) => (
                  <Input
                    {...field}
                    type="number"
                    min={1}
                    placeholder="Ex: 40"
                  />
                )}
              </FormField>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <div className="flex items-center gap-2 mb-3">
              <Clock className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-medium text-foreground">
                Bairros <span className="text-destructive ml-0.5">*</span>
              </span>
            </div>

            <div className="flex gap-2">
              <Input
                value={neighborhoodInput}
                onChange={(e) => setNeighborhoodInput(e.target.value)}
                onKeyDown={handleNeighborhoodKeyDown}
                placeholder="Digite o nome do bairro e pressione Enter"
                className="flex-1"
              />
              <Button type="button" variant="secondary" onClick={addNeighborhood}>
                Adicionar
              </Button>
            </div>

            {errors.neighborhoods && (
              <p className="text-xs text-destructive">{errors.neighborhoods.message}</p>
            )}

            {neighborhoods.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {neighborhoods.map((name: string, index: number) => (
                  <span
                    key={index}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 text-primary rounded-full text-sm font-medium ring-1 ring-primary/20"
                  >
                    {name}
                    <button
                      type="button"
                      onClick={() => removeNeighborhood(index)}
                      className="ml-0.5 p-0.5 rounded-full hover:bg-primary/20 transition-colors"
                      aria-label={`Remover ${name}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {neighborhoods.length === 0 && (
              <p className="text-xs text-muted-foreground pt-1">
                Adicione pelo menos um bairro para definir a area de cobertura desta zona.
              </p>
            )}
          </div>
        </FormCard>
      </form>
    </div>
  );
}
